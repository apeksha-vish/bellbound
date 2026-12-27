import { useEffect, useMemo, useRef, useState } from 'react';
import type { CharacterPreviewHandle } from './characterPreviewScene';

const MAX_MODEL_BYTES = 25 * 1024 * 1024;

function clipLabel(clip: string) {
  return ({ Man_Idle: 'Idle', Man_Walk: 'Walk', Man_Clapping: 'Clap' } as Record<string, string>)[clip] ?? clip;
}

type ModelFolder = { name: string; folders: Map<string, ModelFolder>; files: File[] };

function folderTree(files: File[]): ModelFolder {
  const root: ModelFolder = { name: '', folders: new Map(), files: [] };
  for (const file of files) {
    const parts = file.webkitRelativePath.split('/').filter(Boolean);
    let folder = root;
    for (const name of parts.slice(0, -1)) {
      let child = folder.folders.get(name);
      if (!child) {
        child = { name, folders: new Map(), files: [] };
        folder.folders.set(name, child);
      }
      folder = child;
    }
    folder.files.push(file);
  }
  return root;
}

function FolderEntries({ folder, selected, onChoose }: { folder: ModelFolder; selected: File | null; onChoose: (file: File) => void }) {
  return <>
    {[...folder.folders.values()].sort((a, b) => a.name.localeCompare(b.name)).map(child => <details key={child.name} open>
      <summary>{child.name}</summary>
      <div className="character-preview-folder-children"><FolderEntries folder={child} selected={selected} onChoose={onChoose} /></div>
    </details>)}
    {[...folder.files].sort((a, b) => a.name.localeCompare(b.name)).map(file => <button key={file.webkitRelativePath} className={selected === file ? 'selected' : ''} onClick={() => onChoose(file)} title={file.webkitRelativePath}>{file.name}</button>)}
  </>;
}

export function CharacterPreview({ onBack }: { onBack: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const preview = useRef<CharacterPreviewHandle | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [folderFiles, setFolderFiles] = useState<File[]>([]);
  const [folderMessage, setFolderMessage] = useState('Choose a folder to browse its GLB files.');
  const [status, setStatus] = useState('Starting character preview...');
  const [clips, setClips] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const tree = useMemo(() => folderTree(folderFiles), [folderFiles]);

  useEffect(() => { folderInput.current?.setAttribute('webkitdirectory', ''); }, []);

  const chooseFile = (chosen: File) => {
    if (!chosen.name.toLowerCase().endsWith('.glb')) { setStatus('Choose a self-contained .glb file.'); return; }
    if (chosen.size > MAX_MODEL_BYTES) { setStatus('Choose a GLB smaller than 25 MB for this preview.'); return; }
    setFile(chosen);
  };

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    setClips([]);
    setSelected('');
    void import('./characterPreviewScene').then(({ startCharacterPreview }) => {
      if (cancelled) return;
      preview.current = startCharacterPreview(element, file, setStatus, (names, initial) => {
        setClips(names);
        setSelected(initial ?? '');
      });
    }).catch((error: unknown) => {
      if (!cancelled) setStatus(`Preview failed: ${error instanceof Error ? error.message : String(error)}`);
    });
    return () => {
      cancelled = true;
      preview.current?.dispose();
      preview.current = null;
    };
  }, [file]);

  return <main className="character-preview">
    <header className="character-preview-toolbar">
      <button className="secondary" onClick={onBack}>← Credits</button>
      <div><p className="eyebrow">Model test</p><h1>Character Preview</h1></div>
      <span>Drag to rotate · Scroll to zoom</span>
    </header>
    <div className="character-preview-stage">
      <aside className="character-preview-browser" aria-label="Model folder browser">
        <label className="secondary" htmlFor="preview-model-folder">Choose model folder</label>
        <input ref={folderInput} id="preview-model-folder" type="file" onChange={event => {
          const selectedFiles = Array.from(event.currentTarget.files ?? []).filter(entry => entry.name.toLowerCase().endsWith('.glb'));
          event.currentTarget.value = '';
          setFolderFiles(selectedFiles);
          setFolderMessage(selectedFiles.length ? `${selectedFiles.length} GLB file${selectedFiles.length === 1 ? '' : 's'} found. Click a model to preview it.` : 'No GLB files found in that folder.');
        }} />
        <p>{folderMessage}</p>
        <div className="character-preview-tree"><FolderEntries folder={tree} selected={file} onChoose={chooseFile} /></div>
      </aside>
      <canvas ref={canvas} aria-label="3D model preview" />
    </div>
    <div className="character-preview-controls">
      <div className="character-preview-source">
        <label className="secondary" htmlFor="preview-model-file">Load local GLB</label>
        <input id="preview-model-file" type="file" accept=".glb,model/gltf-binary" onChange={event => {
          const chosen = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (chosen) chooseFile(chosen);
        }} />
        {file && <button className="secondary" onClick={() => setFile(null)}>Bundled model</button>}
        <span>{file?.name ?? 'Male_Shirt.glb'}</span>
      </div>
      <p role="status">{status}</p>
      <div className="character-preview-animations" aria-label="Model animations">
        {clips.length ? clips.map(clip => <button key={clip} className={selected === clip ? 'primary' : 'secondary'} onClick={() => { preview.current?.play(clip); setSelected(clip); }}>{clipLabel(clip)}</button>) : <span>No animation clips available</span>}
      </div>
    </div>
  </main>;
}
