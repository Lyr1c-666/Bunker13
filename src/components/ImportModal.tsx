import { useState, type FormEvent } from 'react';
import { decodeResult } from '../lib/code';
import type { DrawResult } from '../lib/types';
import { Modal } from './Modal';

interface Props {
  onImport: (result: DrawResult) => void;
  onClose: () => void;
}

export function ImportModal({ onImport, onClose }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      const result = decodeResult(value);
      onImport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '配装码无法读取');
    }
  };

  return (
    <Modal eyebrow="LOADOUT CODE" title="读取队友的配装" onClose={onClose}>
      <form className="import-form" onSubmit={submit}>
        <label htmlFor="import-code">粘贴配装码，或者带 `?c=` 的分享链接</label>
        <textarea
          id="import-code"
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(''); }}
          placeholder="B13-1-XXXX-…"
          rows={4}
          spellCheck={false}
          autoFocus
        />
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
          <button type="submit" className="btn btn-primary" disabled={!value.trim()}>读取配装</button>
        </div>
      </form>
    </Modal>
  );
}
