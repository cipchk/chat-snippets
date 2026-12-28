import * as React from 'react';
import snippetLogo from '../../../assets/logo/icon.svg';
import type { Translate } from './client-types';
import type { PaletteController } from './palette-controller';
import { TOOLBAR_CSS } from './style';

/** 片段品牌图标，工具栏按钮与命令菜单共用。 */
export function SnippetIcon({ size = 14, className }: {
  size?: number;
  className?: string;
}): React.ReactElement {
  return <img className={className} src={snippetLogo} alt="" width={size} height={size} draggable={false} />;
}

export function makeButton(controller: PaletteController) {
  return function SnippetButton({ sessionId, t, useShowEntry }: {
    sessionId?: string;
    t: Translate;
    useShowEntry: <S>(selector: (showEntry: boolean) => S) => S;
  }): React.ReactElement | null {
    // 只隐藏输入框入口；快捷键、/ 菜单中的片段命令和搜索面板保持可用。
    const showEntry = useShowEntry((value) => value);
    if (!showEntry) return null;
    return (
      <>
        <style>{TOOLBAR_CSS}</style>
        <button
          type="button"
          className="cs-toolbar"
          aria-label={t('button.label')}
          title={t('button.title')}
          // 按下时不抢走编辑器焦点，打开面板前仍能读取当前选区。
          onMouseDown={(event) => { event.preventDefault(); }}
          onClick={() => { controller.open(sessionId); }}
        >
          <SnippetIcon size={18} className="cs-toolbar-logo" />
        </button>
      </>
    );
  };
}
