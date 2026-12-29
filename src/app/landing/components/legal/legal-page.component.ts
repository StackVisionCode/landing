import { HttpErrorResponse } from '@angular/common/http';
import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, OnDestroy, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, SafeHtml, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, combineLatest, map, merge, of, startWith, Subject, switchMap } from 'rxjs';
import { PLATFORM_BRAND } from '@core/config/site-config';
import { LEGAL_COPY } from '@core/i18n/legal-copy';
import { TranslationStore } from '@core/i18n/translation.store';
import { LEGAL_LOCALES, LegalText, legalDay, legalTitle } from '@core/legal/legal.model';
import { LegalService } from '@core/legal/legal.service';
import { LegalShellComponent } from './legal-shell.component';
import { LegalPageState, LegalStateComponent } from './legal-state.component';

/** Mínimo de caracteres para buscar (con 1 letra se marcaría medio documento). */
const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 150;
const HIT_CLASS = 'legal-search-hit';
const ACTIVE_HIT_CLASS = 'legal-search-hit--active';

interface LegalSection {
  id: string;
  title: string;
}

interface LegalView {
  state: LegalPageState;
  text: LegalText | null;
}

/**
 * Un documento legal público: `/legal/:slug` (el vigente), `/legal/:slug/:version` (esa versión, para siempre) y las
 * direcciones de siempre, /terms y /privacy, cuyo `slug` llega por route data. El HTML entra por [innerHTML] y lo viste
 * .legal-prose, en styles.css global, porque los estilos del componente no alcanzan al contenido inyectado.
 */
@Component({
  selector: 'app-legal-page',
  imports: [NgTemplateOutlet, RouterLink, LegalShellComponent, LegalStateComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './legal-page.component.html',
})
export class LegalPageComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly legal = inject(LegalService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly translation = inject(TranslationStore);
  protected readonly t = this.translation.t;
  protected readonly c = computed(() => LEGAL_COPY[this.translation.lang()]);

  protected readonly retry$ = new Subject<void>();
  protected readonly state = signal<LegalPageState>('loading');
  protected readonly text = signal<LegalText | null>(null);
  protected readonly content = signal<SafeHtml | string>('');
  protected readonly sections = signal<LegalSection[]>([]);

  protected readonly title = computed(() => {
    const text = this.text();
    return text ? legalTitle(text.document, this.translation.lang()) : this.c().center;
  });
  /** Idioma del texto, que puede no ser el de la página. */
  protected readonly textLang = computed(() => (this.text()?.locale === LEGAL_LOCALES.es ? 'es' : 'en'));
  protected readonly languageNotice = computed(() => {
    if (this.translation.lang() === 'en') return null;
    return this.textLang() === 'en' ? this.c().englishOnly : this.c().englishControls;
  });
  /** Qué decir de la fecha: rige, todavía no, o ya la sustituyó otra. */
  protected readonly period = computed(() => {
    const text = this.text();
    if (!text) return null;
    const lang = this.translation.lang();
    const from = legalDay(text.effectiveFromUtc, lang);
    if (text.isCurrent) return { current: this.c().inEffectSince(from), warning: null };
    const warning =
      text.effectiveUntilUtc && Date.parse(text.effectiveFromUtc) <= Date.now()
        ? this.c().replaced(from, legalDay(text.effectiveUntilUtc, lang))
        : this.c().notYet(from);
    return { current: null, warning };
  });
  /** La versión anunciada, solo mientras se lee la vigente. */
  protected readonly upcoming = computed(() => {
    const text = this.text();
    const next = text?.isCurrent ? text.document.next : null;
    return next && { version: next.version, notice: this.c().newVersionFrom(legalDay(next.effectiveFromUtc, this.translation.lang())) };
  });
  protected readonly pdfUrl = computed(() => {
    const text = this.text();
    return text?.hasPdf ? this.legal.pdfUrl(text.document.slug, text.locale, text.version) : null;
  });

  // Buscador dentro del documento: resalta coincidencias con <mark> y salta entre ellas.
  private readonly article = viewChild<ElementRef<HTMLElement>>('legalArticle');
  protected readonly query = signal('');
  protected readonly matchCount = signal(0);
  protected readonly activeMatch = signal(0);
  private hits: HTMLElement[] = [];
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.title()} - ${PLATFORM_BRAND}`));

    const address$ = this.route.paramMap.pipe(
      map(params => ({
        slug: params.get('slug') ?? (this.route.snapshot.data['slug'] as string),
        version: params.get('version'),
      })),
    );
    combineLatest([address$, toObservable(this.translation.lang), merge(of(null), this.retry$)])
      .pipe(
        switchMap(([{ slug, version }, lang]) => this.read(slug, LEGAL_LOCALES[lang], version)),
        takeUntilDestroyed(),
      )
      .subscribe(view => this.show(view));
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
  }

  private read(slug: string, locale: string, version: string | null): Observable<LegalView> {
    return this.legal.text(slug, locale, version).pipe(
      map((text): LegalView => ({ state: 'ready', text })),
      catchError((error: HttpErrorResponse) =>
        of<LegalView>({ state: error.status === 404 ? 'not-found' : 'error', text: null }),
      ),
      startWith<LegalView>({ state: 'loading', text: null }),
    );
  }

  private show({ state, text }: LegalView): void {
    // El contenido se vuelve a pintar entero: los <mark> viejos desaparecen con él.
    this.hits = [];
    this.query.set('');
    this.matchCount.set(0);
    this.activeMatch.set(0);
    this.state.set(state);
    this.text.set(text);
    if (text) this.render(text.html);
  }

  protected onQueryChange(value: string): void {
    this.query.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.runSearch(), SEARCH_DEBOUNCE_MS);
  }

  /** Enter = siguiente, Shift+Enter = anterior, Escape = borrar. */
  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (this.searchTimer) {
        // Enter antes de que venza el debounce: buscar ya, sin saltar dos veces.
        clearTimeout(this.searchTimer);
        this.searchTimer = null;
        this.runSearch();
        return;
      }
      this.goTo(this.activeMatch() + (event.shiftKey ? -1 : 1));
    } else if (event.key === 'Escape') {
      this.clearSearch();
    }
  }

  protected nextMatch(): void {
    this.goTo(this.activeMatch() + 1);
  }

  protected prevMatch(): void {
    this.goTo(this.activeMatch() - 1);
  }

  protected clearSearch(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = null;
    this.query.set('');
    this.clearHighlights();
  }

  private runSearch(): void {
    this.searchTimer = null;
    this.clearHighlights();
    const root = this.article()?.nativeElement;
    const term = this.query().trim();
    if (!root || term.length < SEARCH_MIN_LENGTH) return;

    const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    // Primero se juntan los nodos de texto y después se modifican: tocar el DOM mientras el
    // TreeWalker recorre lo desordena.
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      pattern.lastIndex = 0;
      if (node.data && pattern.test(node.data)) textNodes.push(node);
    }

    for (const node of textNodes) {
      const fragment = document.createDocumentFragment();
      let last = 0;
      pattern.lastIndex = 0;
      for (const match of node.data.matchAll(pattern)) {
        const start = match.index ?? 0;
        if (start > last) fragment.append(node.data.slice(last, start));
        const mark = document.createElement('mark');
        mark.className = HIT_CLASS;
        mark.textContent = match[0];
        fragment.append(mark);
        this.hits.push(mark);
        last = start + match[0].length;
      }
      if (last < node.data.length) fragment.append(node.data.slice(last));
      node.replaceWith(fragment);
    }

    this.matchCount.set(this.hits.length);
    if (this.hits.length) this.goTo(0);
  }

  /** Activa la coincidencia `index` (circular) y la centra en pantalla. */
  private goTo(index: number): void {
    const total = this.hits.length;
    if (!total) return;
    const next = ((index % total) + total) % total;
    this.hits[this.activeMatch()]?.classList.remove(ACTIVE_HIT_CLASS);
    this.activeMatch.set(next);
    const hit = this.hits[next];
    hit.classList.add(ACTIVE_HIT_CLASS);
    hit.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /** Quita los <mark> devolviendo su texto y re-une los nodos de texto partidos. */
  private clearHighlights(): void {
    const parents = new Set<Node>();
    for (const hit of this.hits) {
      const parent = hit.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(hit.textContent ?? ''), hit);
      parents.add(parent);
    }
    parents.forEach(parent => parent.normalize());
    this.hits = [];
    this.matchCount.set(0);
    this.activeMatch.set(0);
  }

  /** Los anchors del índice son `href="#seccion"`. Con el `<base href="/">` de Angular, un fragmento
   *  suelto resuelve contra la raíz y navega al landing en vez de hacer scroll. Se intercepta el clic,
   *  se cancela la navegación y se hace scroll al elemento por id (que sobrevive gracias al bypass). */
  protected onContentClick(event: MouseEvent): void {
    const anchor = (event.target as HTMLElement | null)?.closest('a');
    const href = anchor?.getAttribute('href') ?? '';
    if (!href.startsWith('#') || href.length < 2) return;
    event.preventDefault();
    this.scrollTo(decodeURIComponent(href.slice(1)));
  }

  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Los documentos de antes llegan como HTML completo, con su <head><style>: se usa solo el <body>. Es contenido
   *  propio, ya limpio en el servidor; se marca como seguro para conservar los ids a los que llevan los índices. */
  private render(html: string): void {
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    this.sections.set(
      Array.from(body.querySelectorAll('h2[id]'), heading => ({
        id: heading.id,
        title: heading.textContent?.trim() ?? '',
      })),
    );
    this.content.set(this.sanitizer.bypassSecurityTrustHtml(body.innerHTML));
  }
}
