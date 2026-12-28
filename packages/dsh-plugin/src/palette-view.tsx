import * as React from 'react';
import { searchSnippets } from '@chat-snippets/core/browser';
import type { SnippetError } from '@chat-snippets/core/browser';
import { PALETTE_MODAL_ID } from './constants';
import type { Translate } from './client-types';
import type { PaletteController, PaletteFailure } from './palette-controller';
import { PALETTE_CSS } from './style';

function SearchGlyph(): React.ReactElement {
  return (
    <svg className="cs-search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function CloseGlyph(): React.ReactElement {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function trapTab(event: React.KeyboardEvent<HTMLDivElement>, dialog: HTMLDivElement | null): void {
  if (dialog === null) return;
  const focusable = [...dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )];
  if (focusable.length === 0) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const first = focusable[0]!;
  const last = focusable.at(-1)!;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function failureText(failure: PaletteFailure, t: Translate): string {
  switch (failure) {
    case 'no-session': return t('palette.failure.noSession');
    case 'no-input': return t('palette.failure.noInput');
    case 'load': return t('palette.failure.load');
    case 'insert': return t('palette.failure.insert');
    case 'blocked': return t('palette.failure.blocked');
  }
}

function ErrorList({ errors }: { errors: readonly SnippetError[] }): React.ReactElement {
  return (
    <div className="cs-warning" role="status">
      {errors.map((error, index) => (
        <div key={`${error.file ?? ''}:${index}`}>
          {error.message}
          {error.file === undefined ? null : <div className="cs-warning-detail">{error.file}</div>}
        </div>
      ))}
    </div>
  );
}

export function Palette({ controller, t }: {
  controller: PaletteController;
  t: Translate;
}): React.ReactElement | null {
  const state = React.useSyncExternalStore(
    controller.state.subscribe,
    controller.state.getSnapshot,
    controller.state.getSnapshot,
  );
  const [query, setQuery] = React.useState('');
  const [selected, setSelected] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const wasOpen = React.useRef(false);
  const results = React.useMemo(
    () => searchSnippets(state.snippets, query),
    [state.snippets, query],
  );
  const blocked = state.failure === 'no-session' || state.failure === 'no-input';
  const close = React.useCallback(() => {
    controller.close({ restoreFocus: true });
  }, [controller]);

  React.useEffect(() => {
    if (state.open && !wasOpen.current) {
      setQuery('');
      setSelected(0);
      // 没有可用输入框时聚焦弹窗本身，保证键盘仍被困在模态层内。
      const target = blocked ? dialogRef.current : inputRef.current;
      target?.focus();
    }
    wasOpen.current = state.open;
  }, [state.open, blocked]);

  React.useEffect(() => {
    setSelected(0);
  }, [query, state.snippets]);

  React.useEffect(() => {
    if (!state.open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-option-index="${selected}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selected, state.open]);

  if (!state.open) return null;

  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    // 中文输入法组合输入期间，Enter/Esc/方向键属于候选词操作，不能被面板抢走。
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      trapTab(event, dialogRef.current);
      return;
    }
    if (event.target !== inputRef.current) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length > 0) setSelected((value) => (value + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length > 0) setSelected((value) => (value - 1 + results.length) % results.length);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const item = results[selected];
      if (item !== undefined) controller.insert(item);
    }
  };

  const banners: React.ReactNode[] = [];
  if (state.failure === 'insert' || state.failure === 'blocked') {
    banners.push(
      <div key="insert-failure" className="cs-error" role="alert">
        {failureText(state.failure, t)}
      </div>,
    );
  }
  if (state.errors.length > 0) {
    banners.push(<ErrorList key="read-errors" errors={state.errors} />);
  }

  let body: React.ReactNode;
  if (blocked) {
    body = <div className="cs-message">{failureText(state.failure, t)}</div>;
  } else if (state.loading) {
    body = <div className="cs-running" role="status">{t('palette.loading')}</div>;
  } else if (state.failure === 'load') {
    body = (
      <div className="cs-empty">
        <div className="cs-message cs-message-error" role="alert">
          {failureText('load', t)}
        </div>
        <button type="button" className="cs-link" onClick={() => { controller.refresh(); }}>
          {t('palette.retry')}
        </button>
      </div>
    );
  } else if (results.length > 0) {
    body = (
      <>
        {banners}
        <div
          id="cs-results"
          ref={listRef}
          role="listbox"
          aria-label={t('palette.results')}
          className="cs-list"
        >
          {results.map((item, index) => (
            <div
              key={`${item.category}:${item.name}:${index}`}
              id={`cs-option-${index}`}
              role="option"
              aria-selected={index === selected}
              data-option-index={index}
              className={index === selected ? 'cs-option cs-option-selected' : 'cs-option'}
              onMouseMove={() => { setSelected(index); }}
              onClick={() => { controller.insert(item); }}
            >
              <div className="cs-option-head">
                <span className="cs-name">{item.name}</span>
                <span className="cs-category">{item.category}</span>
              </div>
              {item.description === undefined
                ? null
                : <div className="cs-description">{item.description}</div>}
            </div>
          ))}
        </div>
      </>
    );
  } else {
    const paths = state.searched.length > 0
      ? (
        <ul className="cs-paths">
          {state.searched.map((path) => (
            <li key={path}><code>{path}</code></li>
          ))}
        </ul>
      )
      : null;
    body = (
      <div className="cs-empty">
        {banners}
        {state.files.length === 0
          ? <div>{t('palette.noFiles')}</div>
          : <div>{t('palette.empty')}</div>}
        {state.files.length === 0 ? paths : null}
      </div>
    );
  }

  return (
    <div
      className="cs-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <style>{PALETTE_CSS}</style>
      <div
        ref={dialogRef}
        className="cs-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cs-palette-title"
        data-shortcut-modal={PALETTE_MODAL_ID}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
      >
        <h2 id="cs-palette-title" className="cs-sr">{t('palette.title')}</h2>
        <div className="cs-search">
          <SearchGlyph />
          <input
            ref={inputRef}
            className="cs-input"
            value={query}
            onChange={(event) => { setQuery(event.target.value); }}
            placeholder={t('palette.placeholder')}
            aria-label={t('palette.searchLabel')}
            role="combobox"
            aria-autocomplete="list"
            aria-controls="cs-results"
            aria-expanded={results.length > 0}
            aria-activedescendant={results.length > 0 ? `cs-option-${selected}` : undefined}
            disabled={blocked}
          />
          <button
            type="button"
            className="cs-icon-button"
            aria-label={t('palette.close')}
            onClick={close}
          >
            <CloseGlyph />
          </button>
        </div>
        <div className="cs-body">{body}</div>
        <div className="cs-footer">
          <span className="cs-source" title={state.files.join('\n')}>
            {state.files.length > 0
              ? `${t('palette.source')}: ${state.files[0]}${state.files.length > 1 ? ` +${state.files.length - 1}` : ''}`
              : ''}
          </span>
          <div className="cs-footer-actions">
            {!blocked
              ? (
                <button type="button" className="cs-link" onClick={() => { controller.refresh(); }}>
                  {t('palette.refresh')}
                </button>
              )
              : null}
            <span className="cs-hint">{t('palette.hint')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function makePalette(controller: PaletteController) {
  return function PaletteEntry({ t }: { t: Translate }): React.ReactElement | null {
    return <Palette controller={controller} t={t} />;
  };
}
