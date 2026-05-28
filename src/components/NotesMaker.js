import React, { useState, useEffect, useRef, useCallback } from 'react';
import { storage } from '../utils/storage';
import {
  Plus, Trash2, Search, Tag, Bold, Italic, Underline, AlignLeft,
  AlignCenter, AlignRight, List, ListOrdered, X, ChevronDown,
  Highlighter, Type, Hash, BookOpen, Star, Archive, Edit3
} from 'lucide-react';
import { format } from 'date-fns';

const NOTE_COLORS = [
  { name: 'Default', bg: 'var(--surface)', accent: 'var(--accent)' },
  { name: 'Rose',    bg: '#fff1f2', accent: '#e11d48' },
  { name: 'Sky',     bg: '#f0f9ff', accent: '#0284c7' },
  { name: 'Emerald', bg: '#f0fdf4', accent: '#059669' },
  { name: 'Amber',   bg: '#fffbeb', accent: '#d97706' },
  { name: 'Violet',  bg: '#f5f3ff', accent: '#7c3aed' },
  { name: 'Pink',    bg: '#fdf2f8', accent: '#db2777' },
  { name: 'Slate',   bg: '#f8fafc', accent: '#475569' },
];

const NOTE_COLORS_DARK = [
  { name: 'Default', bg: 'var(--surface)', accent: 'var(--accent)' },
  { name: 'Rose',    bg: '#1c0a0d', accent: '#fb7185' },
  { name: 'Sky',     bg: '#0a1628', accent: '#38bdf8' },
  { name: 'Emerald', bg: '#0a1c12', accent: '#34d399' },
  { name: 'Amber',   bg: '#1c1408', accent: '#fbbf24' },
  { name: 'Violet',  bg: '#130d1c', accent: '#a78bfa' },
  { name: 'Pink',    bg: '#1c0a16', accent: '#f472b6' },
  { name: 'Slate',   bg: '#0f1117', accent: '#94a3b8' },
];

const HIGHLIGHT_COLORS = ['#fef08a','#bbf7d0','#bfdbfe','#fecaca','#e9d5ff','#fed7aa'];

const TAGS = ['Study','Work','Ideas','Personal','Important','Research','Todo','Reference'];

const TEXT_SIZES = [
  { label: 'H1', tag: 'h1', style: { fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-head)' } },
  { label: 'H2', tag: 'h2', style: { fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-head)' } },
  { label: 'H3', tag: 'h3', style: { fontSize: 18, fontWeight: 700 } },
  { label: 'Normal', tag: 'p', style: { fontSize: 14, fontWeight: 400 } },
  { label: 'Small', tag: 'small', style: { fontSize: 12, fontWeight: 400 } },
  { label: 'Caption', tag: 'caption', style: { fontSize: 11, fontWeight: 400, color: 'var(--text2)' } },
];

function RichEditor({ value, onChange, color }) {
  const editorRef = useRef(null);
  const [showHighlight, setShowHighlight] = useState(false);
  const [showTextSize, setShowTextSize] = useState(false);

  const exec = (cmd, val = null) => {
    document.execCommand(cmd, false, val);
    editorRef.current?.focus();
  };

  const applyHighlight = (color) => {
    exec('hiliteColor', color);
    setShowHighlight(false);
  };

  const applyTextSize = (size) => {
    // Wrap selection in a span
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const span = document.createElement('span');
      Object.assign(span.style, { fontSize: size.style.fontSize + 'px', fontWeight: size.style.fontWeight, fontFamily: size.style.fontFamily || '' });
      range.surroundContents(span);
    }
    setShowTextSize(false);
    editorRef.current?.focus();
  };

  const handleInput = () => {
    onChange(editorRef.current?.innerHTML || '');
  };

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, []);

  const ToolBtn = ({ onClick, title, children, active }) => (
    <button onMouseDown={e => { e.preventDefault(); onClick(); }} title={title}
      style={{ background: active ? 'var(--bg2)' : 'none', border: 'none', cursor: 'pointer',
        color: 'var(--text2)', padding: '5px 7px', borderRadius: 6, display: 'flex', alignItems: 'center',
        transition: 'all 0.15s', fontSize: 13 }}>
      {children}
    </button>
  );

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, padding: '6px 8px', borderBottom: '1px solid var(--border)', background: 'var(--bg2)', alignItems: 'center' }}>
        {/* Text size */}
        <div style={{ position: 'relative' }}>
          <button onMouseDown={e => { e.preventDefault(); setShowTextSize(s => !s); setShowHighlight(false); }}
            style={{ background: showTextSize ? 'var(--bg)' : 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)',
              padding: '5px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
            <Type size={14}/> Size <ChevronDown size={10}/>
          </button>
          {showTextSize && (
            <div style={{ position: 'absolute', top: '100%', left: 0, background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', zIndex: 100, minWidth: 120, overflow: 'hidden' }}>
              {TEXT_SIZES.map(sz => (
                <button key={sz.label} onMouseDown={e => { e.preventDefault(); applyTextSize(sz); }}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', background: 'none',
                    border: 'none', cursor: 'pointer', color: 'var(--text)', ...sz.style, transition: 'background 0.1s' }}
                  onMouseEnter={e => e.target.style.background = 'var(--bg2)'}
                  onMouseLeave={e => e.target.style.background = 'none'}>
                  {sz.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }}/>

        <ToolBtn onClick={() => exec('bold')} title="Bold"><Bold size={14}/></ToolBtn>
        <ToolBtn onClick={() => exec('italic')} title="Italic"><Italic size={14}/></ToolBtn>
        <ToolBtn onClick={() => exec('underline')} title="Underline"><Underline size={14}/></ToolBtn>
        <ToolBtn onClick={() => exec('strikeThrough')} title="Strikethrough"><span style={{ textDecoration: 'line-through', fontSize: 13, fontWeight: 600 }}>S</span></ToolBtn>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }}/>

        {/* Highlight */}
        <div style={{ position: 'relative' }}>
          <button onMouseDown={e => { e.preventDefault(); setShowHighlight(s => !s); setShowTextSize(false); }}
            style={{ background: showHighlight ? 'var(--bg)' : 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)',
              padding: '5px 7px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 3, fontSize: 12 }}>
            <Highlighter size={14}/> <ChevronDown size={10}/>
          </button>
          {showHighlight && (
            <div style={{ position: 'absolute', top: '100%', left: 0, background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', zIndex: 100, padding: 8, display: 'flex', gap: 6 }}>
              {HIGHLIGHT_COLORS.map(hc => (
                <button key={hc} onMouseDown={e => { e.preventDefault(); applyHighlight(hc); }}
                  style={{ width: 22, height: 22, borderRadius: 4, background: hc, border: '2px solid var(--border)', cursor: 'pointer' }}/>
              ))}
              <button onMouseDown={e => { e.preventDefault(); exec('removeFormat'); setShowHighlight(false); }}
                style={{ width: 22, height: 22, borderRadius: 4, border: '2px solid var(--border)', background: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--text2)' }}>✕</button>
            </div>
          )}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }}/>

        <ToolBtn onClick={() => exec('justifyLeft')} title="Align Left"><AlignLeft size={14}/></ToolBtn>
        <ToolBtn onClick={() => exec('justifyCenter')} title="Center"><AlignCenter size={14}/></ToolBtn>
        <ToolBtn onClick={() => exec('justifyRight')} title="Align Right"><AlignRight size={14}/></ToolBtn>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }}/>

        <ToolBtn onClick={() => exec('insertUnorderedList')} title="Bullet List"><List size={14}/></ToolBtn>
        <ToolBtn onClick={() => exec('insertOrderedList')} title="Numbered List"><ListOrdered size={14}/></ToolBtn>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 2px' }}/>

        <ToolBtn onClick={() => exec('superscript')} title="Superscript"><span style={{ fontSize: 12 }}>x²</span></ToolBtn>
        <ToolBtn onClick={() => exec('subscript')} title="Subscript"><span style={{ fontSize: 12 }}>x₂</span></ToolBtn>
        <ToolBtn onClick={() => exec('removeFormat')} title="Clear Format"><span style={{ fontSize: 12, fontWeight: 700 }}>Aa</span></ToolBtn>
      </div>

      {/* Editor area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        style={{
          minHeight: 200, padding: '14px 16px', outline: 'none', fontSize: 14, lineHeight: 1.7,
          color: 'var(--text)', background: 'transparent',
          fontFamily: 'var(--font-body)',
        }}
        data-placeholder="Start writing your note... ✍️ (use the toolbar above for formatting)"
      />
      <style>{`
        [contenteditable]:empty:before { content: attr(data-placeholder); color: var(--text2); pointer-events: none; }
        [contenteditable] h1 { font-size: 28px; font-weight: 800; font-family: var(--font-head); margin: 8px 0 4px; }
        [contenteditable] h2 { font-size: 22px; font-weight: 700; font-family: var(--font-head); margin: 6px 0 4px; }
        [contenteditable] h3 { font-size: 18px; font-weight: 700; margin: 4px 0; }
        [contenteditable] ul, [contenteditable] ol { padding-left: 24px; margin: 4px 0; }
        [contenteditable] li { margin: 2px 0; }
        [contenteditable] blockquote { border-left: 3px solid var(--accent); padding-left: 12px; color: var(--text2); margin: 8px 0; }
      `}</style>
    </div>
  );
}

export default function NotesMaker() {
  const [notes, setNotes] = useState(() => storage.get('notes'));
  const [search, setSearch] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [activeNote, setActiveNote] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', content: '', tags: [], color: 0, starred: false });
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const colorPalette = isDark ? NOTE_COLORS_DARK : NOTE_COLORS;

  useEffect(() => { storage.set('notes', notes); }, [notes]);

  const createNote = () => {
    const newNote = {
      id: Date.now().toString(), title: 'Untitled Note', content: '',
      tags: [], color: 0, starred: false, archived: false,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    setNotes(n => [newNote, ...n]);
    setActiveNote(newNote);
    setEditForm({ title: 'Untitled Note', content: '', tags: [], color: 0, starred: false });
    setIsEditing(true);
  };

  const saveNote = () => {
    if (!activeNote) return;
    const updated = { ...activeNote, ...editForm, updatedAt: new Date().toISOString() };
    setNotes(n => n.map(note => note.id === activeNote.id ? updated : note));
    setActiveNote(updated);
    setIsEditing(false);
  };

  const deleteNote = (id) => {
    setNotes(n => n.filter(note => note.id !== id));
    if (activeNote?.id === id) { setActiveNote(null); setIsEditing(false); }
  };

  const toggleStar = (id) => {
    setNotes(n => n.map(note => note.id === id ? { ...note, starred: !note.starred } : note));
    if (activeNote?.id === id) setActiveNote(a => ({ ...a, starred: !a.starred }));
  };

  const toggleTag = (tag) => {
    setEditForm(f => ({
      ...f, tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag]
    }));
  };

  const openNote = (note) => {
    setActiveNote(note);
    setEditForm({ title: note.title, content: note.content, tags: note.tags, color: note.color, starred: note.starred });
    setIsEditing(false);
  };

  const filteredNotes = notes.filter(n => {
    const matchSearch = !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase());
    const matchTag = !filterTag || n.tags.includes(filterTag);
    return matchSearch && matchTag && !n.archived;
  });

  const starredNotes = filteredNotes.filter(n => n.starred);
  const regularNotes = filteredNotes.filter(n => !n.starred);

  const wordCount = (html) => {
    const text = html.replace(/<[^>]*>/g, ' ');
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 130px)', gap: 0, background: 'var(--bg)', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border)' }}>
      {/* Sidebar */}
      <div style={{ width: 280, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface)', flexShrink: 0 }}>
        {/* Header */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
              <BookOpen size={16} style={{ color: 'var(--accent)' }}/> Notes
            </div>
            <button className="btn btn-primary" onClick={createNote} style={{ padding: '5px 10px', fontSize: 12 }}>
              <Plus size={13}/> New
            </button>
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text2)' }}/>
            <input className="input" placeholder="Search notes..." style={{ paddingLeft: 30, fontSize: 13, width: '100%' }}
              value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
        </div>

        {/* Tags filter */}
        <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          <button onClick={() => setFilterTag('')}
            style={{ padding: '2px 8px', borderRadius: 12, border: `1.5px solid ${!filterTag ? 'var(--accent)' : 'var(--border)'}`,
              background: !filterTag ? 'var(--accent)' : 'transparent', color: !filterTag ? '#fff' : 'var(--text2)',
              cursor: 'pointer', fontSize: 11, fontWeight: 600 }}>All</button>
          {TAGS.map(tag => (
            <button key={tag} onClick={() => setFilterTag(filterTag === tag ? '' : tag)}
              style={{ padding: '2px 8px', borderRadius: 12, border: `1.5px solid ${filterTag === tag ? 'var(--accent)' : 'var(--border)'}`,
                background: filterTag === tag ? 'var(--accent)' : 'transparent', color: filterTag === tag ? '#fff' : 'var(--text2)',
                cursor: 'pointer', fontSize: 11 }}>
              {tag}
            </button>
          ))}
        </div>

        {/* Notes list */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filteredNotes.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text2)' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📝</div>
              <div style={{ fontSize: 13 }}>No notes yet. Create one!</div>
            </div>
          ) : (
            <>
              {starredNotes.length > 0 && (
                <>
                  <div style={{ padding: '8px 16px 4px', fontSize: 11, fontWeight: 700, color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Star size={11} style={{ fill: '#f5a623', color: '#f5a623' }}/> STARRED
                  </div>
                  {starredNotes.map(note => <NoteCard key={note.id} note={note} active={activeNote?.id === note.id} onClick={() => openNote(note)} onDelete={deleteNote} onStar={toggleStar} colorPalette={colorPalette}/>)}
                  {regularNotes.length > 0 && <div style={{ padding: '8px 16px 4px', fontSize: 11, fontWeight: 700, color: 'var(--text2)' }}>NOTES</div>}
                </>
              )}
              {regularNotes.map(note => <NoteCard key={note.id} note={note} active={activeNote?.id === note.id} onClick={() => openNote(note)} onDelete={deleteNote} onStar={toggleStar} colorPalette={colorPalette}/>)}
            </>
          )}
        </div>

        <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text2)', textAlign: 'center' }}>
          {notes.filter(n => !n.archived).length} notes
        </div>
      </div>

      {/* Main editor */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: activeNote ? colorPalette[editForm.color || 0]?.bg : 'var(--bg)' }}>
        {!activeNote ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, color: 'var(--text2)' }}>
            <div style={{ fontSize: 56 }}>📖</div>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 20, fontWeight: 700 }}>Your Digital Notebook</div>
            <div style={{ fontSize: 14, maxWidth: 300, textAlign: 'center', lineHeight: 1.6 }}>
              Select a note to read it, or create a new one. Rich formatting, tags, colors — the works!
            </div>
            <button className="btn btn-primary" onClick={createNote}>
              <Plus size={16}/> Create Your First Note
            </button>
          </div>
        ) : (
          <>
            {/* Note header */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
              {isEditing ? (
                <input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                  style={{ flex: 1, fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-head)', background: 'none', border: 'none', outline: 'none', color: colorPalette[editForm.color]?.accent || 'var(--accent)' }}
                  placeholder="Note title..."/>
              ) : (
                <h2 style={{ flex: 1, fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-head)', color: colorPalette[activeNote.color || 0]?.accent || 'var(--accent)' }}>
                  {activeNote.title}
                </h2>
              )}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button onClick={() => toggleStar(activeNote.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: activeNote.starred ? '#f5a623' : 'var(--text2)' }}>
                  <Star size={16} style={{ fill: activeNote.starred ? '#f5a623' : 'none' }}/>
                </button>
                {isEditing ? (
                  <>
                    <button className="btn btn-primary" onClick={saveNote} style={{ fontSize: 13, padding: '6px 14px' }}>Save</button>
                    <button className="btn btn-ghost" onClick={() => { setIsEditing(false); setEditForm({ title: activeNote.title, content: activeNote.content, tags: activeNote.tags, color: activeNote.color, starred: activeNote.starred }); }} style={{ fontSize: 13, padding: '6px 12px' }}>Cancel</button>
                  </>
                ) : (
                  <button className="btn btn-ghost" onClick={() => setIsEditing(true)} style={{ fontSize: 13, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Edit3 size={13}/> Edit
                  </button>
                )}
                <button onClick={() => deleteNote(activeNote.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}>
                  <Trash2 size={15}/>
                </button>
              </div>
            </div>

            {/* Edit options bar (only when editing) */}
            {isEditing && (
              <div style={{ padding: '8px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
                {/* Color picker */}
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600, marginRight: 2 }}>Color:</span>
                  {colorPalette.map((c, i) => (
                    <button key={i} onClick={() => setEditForm(f => ({ ...f, color: i }))}
                      style={{ width: 20, height: 20, borderRadius: '50%', background: c.accent,
                        border: `2px solid ${editForm.color === i ? 'var(--text)' : 'transparent'}`,
                        cursor: 'pointer', transition: 'transform 0.15s', transform: editForm.color === i ? 'scale(1.2)' : 'scale(1)' }}/>
                  ))}
                </div>
                {/* Tags */}
                <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600, marginRight: 2 }}><Tag size={11}/> Tags:</span>
                  {TAGS.map(tag => (
                    <button key={tag} onClick={() => toggleTag(tag)}
                      style={{ padding: '2px 8px', borderRadius: 10, border: `1.5px solid ${editForm.tags.includes(tag) ? colorPalette[editForm.color]?.accent || 'var(--accent)' : 'var(--border)'}`,
                        background: editForm.tags.includes(tag) ? (colorPalette[editForm.color]?.accent || 'var(--accent)') + '22' : 'transparent',
                        color: editForm.tags.includes(tag) ? colorPalette[editForm.color]?.accent || 'var(--accent)' : 'var(--text2)',
                        cursor: 'pointer', fontSize: 11, fontWeight: 600, transition: 'all 0.15s' }}>
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tags display (when not editing) */}
            {!isEditing && activeNote.tags?.length > 0 && (
              <div style={{ padding: '6px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6, flexShrink: 0 }}>
                {activeNote.tags.map(tag => (
                  <span key={tag} style={{ padding: '2px 8px', borderRadius: 10,
                    background: (colorPalette[activeNote.color || 0]?.accent || 'var(--accent)') + '22',
                    color: colorPalette[activeNote.color || 0]?.accent || 'var(--accent)',
                    fontSize: 11, fontWeight: 600 }}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Content */}
            <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
              {isEditing ? (
                <RichEditor value={editForm.content} onChange={c => setEditForm(f => ({ ...f, content: c }))} color={colorPalette[editForm.color]?.accent}/>
              ) : (
                <div style={{ fontSize: 14, lineHeight: 1.8, color: 'var(--text)' }}
                  dangerouslySetInnerHTML={{ __html: activeNote.content || '<p style="color:var(--text2)">Empty note. Click Edit to start writing!</p>' }}/>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '8px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text2)', flexShrink: 0 }}>
              <span>Created {format(new Date(activeNote.createdAt), 'MMM d, yyyy')}</span>
              <span>Updated {format(new Date(activeNote.updatedAt), 'MMM d, h:mm a')}</span>
              <span>{wordCount(activeNote.content || '')} words</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function NoteCard({ note, active, onClick, onDelete, onStar, colorPalette }) {
  const accent = colorPalette[note.color || 0]?.accent || 'var(--accent)';
  const preview = note.content.replace(/<[^>]*>/g, ' ').trim().slice(0, 80);
  return (
    <div onClick={onClick} style={{
      padding: '10px 16px', cursor: 'pointer', transition: 'background 0.15s',
      background: active ? 'var(--bg2)' : 'transparent', borderLeft: active ? `3px solid ${accent}` : '3px solid transparent',
      position: 'relative',
    }}
    onMouseEnter={e => !active && (e.currentTarget.style.background = 'var(--bg)')}
    onMouseLeave={e => !active && (e.currentTarget.style.background = 'transparent')}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 3 }}>
        <div style={{ fontWeight: 700, fontSize: 13, color: active ? accent : 'var(--text)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {note.starred && <Star size={11} style={{ fill: '#f5a623', color: '#f5a623', marginRight: 4, verticalAlign: 'middle' }}/>}
          {note.title}
        </div>
        <button onClick={e => { e.stopPropagation(); onDelete(note.id); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', padding: '0 0 0 6px', flexShrink: 0, opacity: 0.6 }}>
          <X size={12}/>
        </button>
      </div>
      <div style={{ fontSize: 12, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.5 }}>
        {preview || 'Empty note...'}
      </div>
      <div style={{ display: 'flex', gap: 4, marginTop: 5, flexWrap: 'wrap' }}>
        {note.tags?.slice(0,3).map(tag => (
          <span key={tag} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: accent + '22', color: accent, fontWeight: 600 }}>
            {tag}
          </span>
        ))}
        <span style={{ fontSize: 10, color: 'var(--text2)', marginLeft: 'auto' }}>{format(new Date(note.updatedAt || note.createdAt), 'MMM d')}</span>
      </div>
    </div>
  );
}
