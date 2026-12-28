import * as React from 'react';
import type { ConfigFormSnapshot, Translate } from './client-types';
import { CONFIG_CSS } from './style';

interface ConfigDraft {
  showEntry: boolean;
  filePath: string;
  mergeStrategy: 'first' | 'merge';
  appendNewline: boolean;
}

interface ConfigMutation {
  readonly op: 'set' | 'unset';
  readonly path: readonly string[];
  readonly value?: unknown;
}

export interface ConfigPageProps {
  readonly t: Translate;
  readonly view: 'summary' | 'page';
  readonly form?: {
    readonly state: ConfigFormSnapshot;
    mutate(ops: readonly ConfigMutation[], expectedRevision?: number): Promise<boolean>;
  } | undefined;
}

function acceptedConfig(value: Record<string, unknown> | undefined): ConfigDraft {
  return {
    showEntry: value?.showEntry !== false,
    filePath: typeof value?.filePath === 'string' ? value.filePath : '',
    mergeStrategy: value?.mergeStrategy === 'merge' ? 'merge' : 'first',
    appendNewline: value?.appendNewline === true,
  };
}

function isAbsoluteConfigPath(value: string): boolean {
  const filePath = value.trim();
  return filePath === ''
    || filePath.startsWith('/')
    || /^[A-Za-z]:[\\/]/u.test(filePath)
    || filePath.startsWith('\\\\');
}

function sameConfigDraft(left: ConfigDraft, right: ConfigDraft): boolean {
  return left.showEntry === right.showEntry
    && left.filePath === right.filePath
    && left.mergeStrategy === right.mergeStrategy
    && left.appendNewline === right.appendNewline;
}

function ConfigPlaceholder({ message }: { readonly message: string }): React.ReactElement {
  return (
    <div className="cs-config">
      <style>{CONFIG_CSS}</style>
      <p className="cs-config-readonly">{message}</p>
    </div>
  );
}

interface CheckboxFieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly onChange: (checked: boolean) => void;
}

function CheckboxField({ id, label, hint, checked, disabled, onChange }: CheckboxFieldProps): React.ReactElement {
  return (
    <div className="cs-config-field">
      <div className="cs-config-check">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={`${id}-hint`}
          onChange={(event) => { onChange(event.target.checked); }}
        />
        <label className="cs-config-label" htmlFor={id}>{label}</label>
      </div>
      <p id={`${id}-hint`} className="cs-config-hint">{hint}</p>
    </div>
  );
}

export function ConfigPage({ t, view, form }: ConfigPageProps): React.ReactElement {
  const showEntryId = React.useId();
  const pathId = React.useId();
  const mergeId = React.useId();
  const newlineId = React.useId();
  const accepted = React.useMemo(
    () => acceptedConfig(form?.state.value),
    [form?.state.value],
  );
  const [draft, setDraft] = React.useState<ConfigDraft | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState(false);
  const edited = React.useRef(false);
  const ready = form?.state.status === 'ready';
  const writable = form?.state.writable === true;

  React.useEffect(() => {
    // 外部变更同步到草稿；用户正在编辑时不能覆盖其输入。
    if (!ready || edited.current) return;
    setDraft(accepted);
  }, [ready, form?.state.revision, accepted]);

  if (view === 'summary') {
    return <span>{t('config.summary')}</span>;
  }

  if (form === undefined || form.state.status === 'unavailable') {
    return <ConfigPlaceholder message={t('config.unavailable')} />;
  }

  if (!ready || draft === null) {
    return <ConfigPlaceholder message={t('config.loading')} />;
  }

  const dirty = !sameConfigDraft(draft, accepted);
  const pathValid = isAbsoluteConfigPath(draft.filePath);
  const canSave = ready
    && writable
    && form.state.revision !== undefined
    && dirty
    && pathValid
    && !saving;

  const markEdited = (next: ConfigDraft): void => {
    edited.current = true;
    setDraft(next);
    setSaved(false);
    setError(false);
  };

  const discard = (): void => {
    edited.current = false;
    setDraft(accepted);
    setSaved(false);
    setError(false);
  };

  const save = async (): Promise<void> => {
    if (!canSave) return;
    setSaving(true);
    setError(false);
    setSaved(false);
    try {
      // 全部字段一次性提交，并带上读取时的 revision，避免覆盖其他编辑者的修改。
      const ok = await form.mutate([
        { op: 'set', path: ['showEntry'], value: draft.showEntry },
        { op: 'set', path: ['filePath'], value: draft.filePath.trim() },
        { op: 'set', path: ['mergeStrategy'], value: draft.mergeStrategy },
        { op: 'set', path: ['appendNewline'], value: draft.appendNewline },
      ], form.state.revision);
      if (!ok) {
        setError(true);
        return;
      }
      edited.current = false;
      setSaved(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const disabled = !writable || saving;

  return (
    <div className="cs-config">
      <style>{CONFIG_CSS}</style>
      <p className="cs-config-intro">{t('config.intro')}</p>

      <CheckboxField
        id={showEntryId}
        label={t('config.showEntry.label')}
        hint={t('config.showEntry.hint')}
        checked={draft.showEntry}
        disabled={disabled}
        onChange={(checked) => { markEdited({ ...draft, showEntry: checked }); }}
      />

      <div className="cs-config-field">
        <label className="cs-config-label" htmlFor={pathId}>{t('config.filePath.label')}</label>
        <input
          id={pathId}
          className="cs-config-input"
          type="text"
          value={draft.filePath}
          placeholder={t('config.filePath.placeholder')}
          disabled={disabled}
          aria-describedby={`${pathId}-hint`}
          aria-invalid={!pathValid}
          onChange={(event) => { markEdited({ ...draft, filePath: event.target.value }); }}
        />
        <p id={`${pathId}-hint`} className="cs-config-hint">{t('config.filePath.hint')}</p>
        {!pathValid
          ? <p className="cs-config-error" role="alert">{t('config.filePath.invalid')}</p>
          : null}
        <p className="cs-config-hint">{t('config.lookupOrder')}</p>
      </div>

      <div className="cs-config-field">
        <label className="cs-config-label" htmlFor={mergeId}>{t('config.mergeStrategy.label')}</label>
        <select
          id={mergeId}
          className="cs-config-select"
          value={draft.mergeStrategy}
          disabled={disabled}
          aria-describedby={`${mergeId}-hint`}
          onChange={(event) => {
            markEdited({
              ...draft,
              mergeStrategy: event.target.value === 'merge' ? 'merge' : 'first',
            });
          }}
        >
          <option value="first">{t('config.mergeStrategy.first')}</option>
          <option value="merge">{t('config.mergeStrategy.merge')}</option>
        </select>
        <p id={`${mergeId}-hint`} className="cs-config-hint">{t('config.mergeStrategy.hint')}</p>
      </div>

      <CheckboxField
        id={newlineId}
        label={t('config.appendNewline.label')}
        hint={t('config.appendNewline.hint')}
        checked={draft.appendNewline}
        disabled={disabled}
        onChange={(checked) => { markEdited({ ...draft, appendNewline: checked }); }}
      />

      {!writable
        ? <p className="cs-config-readonly">{t('config.readOnly')}</p>
        : null}
      {dirty ? <p className="cs-config-hint">{t('config.unsaved')}</p> : null}
      {error ? <p className="cs-config-error" role="alert">{t('config.saveFailed')}</p> : null}
      {saved ? <p className="cs-config-success" role="status">{t('config.saved')}</p> : null}

      <div className="cs-config-actions">
        <button
          type="button"
          className="cs-config-button cs-config-button-primary"
          disabled={!canSave}
          onClick={() => { void save(); }}
        >
          {saving ? t('config.saving') : t('config.save')}
        </button>
        <button
          type="button"
          className="cs-config-button"
          disabled={!dirty || saving}
          onClick={discard}
        >
          {t('config.discard')}
        </button>
      </div>
    </div>
  );
}
