import { useEffect, useRef } from 'react';

type SaveHandler = () => Promise<void>;

interface OpenEditor {
  save: () => SaveHandler | undefined;
}

const openEditors: OpenEditor[] = [];

export const SKIP_UNSAVED_PROMPT = { skipUnsavedPrompt: true } as const;

export const hasUnsavedWork = () => openEditors.length > 0;

export const latestSaveHandler = (): SaveHandler | undefined =>
  openEditors[openEditors.length - 1]?.save();

export const useUnsavedWork = (dirty: boolean, save?: SaveHandler) => {
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    if (!dirty) return;
    const editor: OpenEditor = { save: () => saveRef.current };
    openEditors.push(editor);
    return () => {
      openEditors.splice(openEditors.indexOf(editor), 1);
    };
  }, [dirty]);
};
