import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import { TextStyleKit } from '@tiptap/extension-text-style';
import { api } from '../lib/api';
import { MediaModal } from './media';
/**
 * Blog article editor. What you see here uses the same styles as the website (.blog-prose),
 * and the server cleans the HTML again before saving.
 */
/** A "section": a group of paragraphs, lists and pictures in a box, so a whole block can be pasted or moved together. */
const Section = Node.create({
  name: 'section',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      variant: {
        default: 'plain',
        parseHTML: (el) => (el.className.match(/pcs-section--(plain|card|note|highlight)/) || [])[1] || 'plain',
        renderHTML: (a) => ({ class: `pcs-section pcs-section--${a.variant}` }),
      },
    };
  },
  parseHTML() { return [{ tag: 'div.pcs-section' }]; },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes), 0]; },
});
const SIZES = [['15px', 'Small'], ['', 'Normal'], ['21px', 'Large'], ['26px', 'Extra large'], ['34px', 'Huge']];
const FONTS = [
  ['', 'Website font'],
  ["Georgia, 'Times New Roman', serif", 'Serif (book style)'],
  ["'Space Grotesk', Inter, sans-serif", 'Heading style'],
  ["Menlo, Consolas, monospace", 'Typewriter'],
];
const SPACING = [['1.4', 'Tight'], ['', 'Normal'], ['2', 'Roomy'], ['2.4', 'Very roomy']];
const COLORS = ['#142033', '#0b2a5b', '#0075d1', '#138808', '#ff9933', '#b35600', '#d92d20', '#7a2e8e', '#5d6b84', '#ffffff'];
const MARKS = ['#fff3c4', '#ffe0b8', '#d6f5e0', '#d6ecff', '#f9d6e8', '#e5e5e5'];
const SECTION_LABEL = { plain: 'Plain section', card: 'Boxed section', note: 'Blue note box', highlight: 'Orange highlight box' };
function stripPastedStyles(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, meta, link, iframe, object').forEach((n) => n.remove());
  doc.querySelectorAll('h1').forEach((h) => { const n = doc.createElement('h2'); n.innerHTML = h.innerHTML; h.replaceWith(n); });
  doc.querySelectorAll('h5, h6').forEach((h) => { const n = doc.createElement('h4'); n.innerHTML = h.innerHTML; h.replaceWith(n); });
  doc.querySelectorAll('font').forEach((f) => f.replaceWith(...f.childNodes));
  doc.querySelectorAll('[style]').forEach((el) => {
    // Keep bold, italic, underline and alignment. Drop the fonts, sizes and colours of the place it was copied from.
    ['font-size', 'font-family', 'line-height', 'color', 'background', 'background-color', 'margin', 'padding', 'width', 'height', 'text-indent', 'letter-spacing'].forEach((p) => el.style.removeProperty(p));
    if (!el.getAttribute('style')?.trim()) el.removeAttribute('style');
  });
  doc.querySelectorAll('[class], [id]').forEach((el) => { el.removeAttribute('class'); el.removeAttribute('id'); });
  return doc.body.innerHTML;
}
function Btn({ on, title, onClick, children, disabled }) {
  return (
    <button type="button" className={`tb${on ? ' tb--on' : ''}`} title={title} aria-label={title} aria-pressed={on || undefined} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{children}</button>
  );
}
function Palette({ title, label, colors, onPick, onClear, current }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="tbpal" ref={ref}>
      <button type="button" className="tb" title={title} aria-label={title} aria-expanded={open} onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen((o) => !o)}>
        {label}<span className="tbpal__bar" style={{ background: current || 'transparent' }} />
      </button>
      {open && (
        <div className="tbpal__pop" onMouseDown={(e) => e.preventDefault()}>
          {colors.map((c) => <button key={c} type="button" className="tbpal__sw" style={{ background: c }} title={c} aria-label={c} onClick={() => { onPick(c); setOpen(false); }} />)}
          <label className="tbpal__custom" title="Any colour">＋<input type="color" onChange={(e) => onPick(e.target.value)} /></label>
          <button type="button" className="tbpal__none" onClick={() => { onClear(); setOpen(false); }}>None</button>
        </div>
      )}
    </div>
  );
}
function Toolbar({ editor, onImage, htmlMode, toggleHtml }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return {};
      const ts = e.getAttributes('textStyle');
      const inSection = e.isActive('section');
      return {
        block: e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : e.isActive('heading', { level: 4 }) ? 'h4' : e.isActive('blockquote') ? 'quote' : 'p',
        size: ts.fontSize || '', family: ts.fontFamily || '', color: ts.color || '',
        spacing: e.getAttributes('paragraph').lineHeight || e.getAttributes('heading').lineHeight || '',
        bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'),
        mark: e.getAttributes('highlight').color || '',
        left: e.isActive({ textAlign: 'left' }), center: e.isActive({ textAlign: 'center' }), right: e.isActive({ textAlign: 'right' }), justify: e.isActive({ textAlign: 'justify' }),
        ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), link: e.isActive('link'),
        table: e.isActive('table'), section: inSection ? e.getAttributes('section').variant : '',
        image: e.isActive('image'), imageWidth: e.getAttributes('image').width || '',
        canUndo: e.can().undo(), canRedo: e.can().redo(),
      };
    },
  });
  const c = () => editor.chain().focus();
  const setBlock = (v) => {
    if (v === 'p') c().setParagraph().unsetBlockquote?.().run();
    else if (v === 'quote') c().setParagraph().setBlockquote().run();
    else { if (editor.isActive('blockquote')) c().unsetBlockquote().run(); c().setHeading({ level: Number(v[1]) }).run(); }
  };
  const setSection = (v) => {
    if (v === '') { c().lift('section').run(); return; }
    if (editor.isActive('section')) c().updateAttributes('section', { variant: v }).run();
    else c().wrapIn('section', { variant: v }).run();
  };
  const link = () => {
    const prev = editor.getAttributes('link').href || 'https://';
    const url = window.prompt('Link address (https://…, or /courses for a page of this website)', prev);
    if (url === null) return;
    if (url === '' || url === 'https://') { c().extendMarkRange('link').unsetLink().run(); return; }
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(url)) { window.alert('The link must start with https://, mailto:, tel: or /'); return; }
    c().extendMarkRange('link').setLink({ href: url }).run();
  };
  const sel = (value, onChange, options, title, cls = '') => (
    <select className={`tbsel ${cls}`} title={title} aria-label={title} value={value} onChange={(e) => onChange(e.target.value)} disabled={htmlMode}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const sizeOptions = SIZES.some(([v]) => v === s.size) ? SIZES : [...SIZES, [s.size, s.size]];
  const fontOptions = FONTS.some(([v]) => v === s.family) ? FONTS : [...FONTS, [s.family, 'Other font']];
  const spacingOptions = SPACING.some(([v]) => v === s.spacing) ? SPACING : [...SPACING, [s.spacing, s.spacing]];
  return (
    <div className="tbar" role="toolbar" aria-label="Formatting">
      <div className="tbar__grp">
        <Btn title="Undo" onClick={() => c().undo().run()} disabled={htmlMode || !s.canUndo}>↶</Btn>
        <Btn title="Redo" onClick={() => c().redo().run()} disabled={htmlMode || !s.canRedo}>↷</Btn>
      </div>
      <div className="tbar__grp">
        {sel(s.block, setBlock, [['p', 'Normal text'], ['h2', 'Large heading'], ['h3', 'Medium heading'], ['h4', 'Small heading'], ['quote', 'Quote']], 'Text style', 'tbsel--wide')}
        {sel(s.size, (v) => (v ? c().setFontSize(v).run() : c().unsetFontSize().run()), sizeOptions, 'Text size')}
        {sel(s.family, (v) => (v ? c().setFontFamily(v).run() : c().unsetFontFamily().run()), fontOptions, 'Font', 'tbsel--wide')}
        {sel(s.spacing, (v) => (v ? c().setLineHeight(v).run() : c().unsetLineHeight().run()), spacingOptions, 'Line spacing')}
      </div>
      <div className="tbar__grp">
        <Btn title="Bold (Ctrl+B)" on={s.bold} onClick={() => c().toggleBold().run()} disabled={htmlMode}><b>B</b></Btn>
        <Btn title="Italic (Ctrl+I)" on={s.italic} onClick={() => c().toggleItalic().run()} disabled={htmlMode}><i>I</i></Btn>
        <Btn title="Underline (Ctrl+U)" on={s.underline} onClick={() => c().toggleUnderline().run()} disabled={htmlMode}><u>U</u></Btn>
        <Btn title="Strikethrough" on={s.strike} onClick={() => c().toggleStrike().run()} disabled={htmlMode}><s>S</s></Btn>
        <Palette title="Text colour" label={<span style={{ fontWeight: 700 }}>A</span>} colors={COLORS} current={s.color} onPick={(v) => c().setColor(v).run()} onClear={() => c().unsetColor().run()} />
        <Palette title="Highlight" label={<span style={{ background: '#ffe58a', padding: '0 4px', fontWeight: 700 }}>ab</span>} colors={MARKS} current={s.mark} onPick={(v) => c().setHighlight({ color: v }).run()} onClear={() => c().unsetHighlight().run()} />
      </div>
      <div className="tbar__grp">
        <Btn title="Align left" on={s.left} onClick={() => c().setTextAlign('left').run()} disabled={htmlMode}>⯇≡</Btn>
        <Btn title="Centre" on={s.center} onClick={() => c().setTextAlign('center').run()} disabled={htmlMode}>≡</Btn>
        <Btn title="Align right" on={s.right} onClick={() => c().setTextAlign('right').run()} disabled={htmlMode}>≡⯈</Btn>
        <Btn title="Justify" on={s.justify} onClick={() => c().setTextAlign('justify').run()} disabled={htmlMode}>☰</Btn>
      </div>
      <div className="tbar__grp">
        <Btn title="Bullet list" on={s.ul} onClick={() => c().toggleBulletList().run()} disabled={htmlMode}>• List</Btn>
        <Btn title="Numbered list" on={s.ol} onClick={() => c().toggleOrderedList().run()} disabled={htmlMode}>1. List</Btn>
        <Btn title="Link" on={s.link} onClick={link} disabled={htmlMode}>Link</Btn>
        <Btn title="Picture from your library" onClick={onImage} disabled={htmlMode}>Picture</Btn>
        <Btn title="Divider line" onClick={() => c().setHorizontalRule().run()} disabled={htmlMode}>―</Btn>
        <Btn title="Table" on={s.table} onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} disabled={htmlMode}>Table</Btn>
      </div>
      <div className="tbar__grp">
        {sel(s.section, setSection, [['', s.section ? 'Remove section' : 'Section…'], ['plain', 'Plain section'], ['card', 'Boxed section'], ['note', 'Blue note box'], ['highlight', 'Orange highlight box']], 'Group content into a section', 'tbsel--wide')}
        <Btn title="Remove formatting from the selected text" onClick={() => c().unsetAllMarks().run()} disabled={htmlMode}>Clear</Btn>
        <Btn title="Edit the HTML code" on={htmlMode} onClick={toggleHtml}>HTML</Btn>
      </div>
      {s.table && !htmlMode && (
        <div className="tbar__grp tbar__grp--sub">
          <span className="small muted">Table:</span>
          <Btn title="Add a row below" onClick={() => c().addRowAfter().run()}>+ Row</Btn>
          <Btn title="Add a column to the right" onClick={() => c().addColumnAfter().run()}>+ Column</Btn>
          <Btn title="Delete this row" onClick={() => c().deleteRow().run()}>− Row</Btn>
          <Btn title="Delete this column" onClick={() => c().deleteColumn().run()}>− Column</Btn>
          <Btn title="Header row on/off" onClick={() => c().toggleHeaderRow().run()}>Header row</Btn>
          <Btn title="Delete the table" onClick={() => c().deleteTable().run()}>Delete table</Btn>
        </div>
      )}
      {s.image && !htmlMode && (
        <div className="tbar__grp tbar__grp--sub">
          <span className="small muted">Picture size:</span>
          {[['280', 'Small'], ['480', 'Medium'], ['720', 'Large'], ['', 'Full width']].map(([w, l]) => (
            <Btn key={l} title={l} on={String(s.imageWidth) === w} onClick={() => c().updateAttributes('image', { width: w ? Number(w) : null, height: null }).run()}>{l}</Btn>
          ))}
          <Btn title="Describe the picture for Google and screen readers" onClick={() => { const alt = window.prompt('Describe the picture in a few words', editor.getAttributes('image').alt || ''); if (alt !== null) c().updateAttributes('image', { alt }).run(); }}>Description</Btn>
        </div>
      )}
    </div>
  );
}
export default function BlogEditor({ value, onChange }) {
  const [libOpen, setLibOpen] = useState(false);
  const [htmlMode, setHtmlMode] = useState(false);
  const [html, setHtml] = useState(value || '');
  const [note, setNote] = useState('');
  const uploadRef = useRef(null);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, code: false, codeBlock: false, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } } }),
      TextStyleKit, TextAlign.configure({ types: ['heading', 'paragraph'] }), Highlight.configure({ multicolor: true }),
      Image.configure({ allowBase64: false }), TableKit.configure({ table: { resizable: false } }), Section,
      Placeholder.configure({ placeholder: 'Start writing here, or paste your article. Use the buttons above for headings, sizes, pictures and sections.' }),
    ],
    content: value || '',
    editorProps: {
      attributes: { class: 'blog-prose blog-prose--edit', 'aria-label': 'Article text' },
      transformPastedHTML: stripPastedStyles,
      handlePaste: (_v, e) => {
        const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
        if (!f) return false;
        uploadRef.current?.(f);
        return true;
      },
      handleDrop: (_v, e) => {
        const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/'));
        if (!f) return false;
        e.preventDefault();
        uploadRef.current?.(f);
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => onChange(ed.isEmpty ? '' : ed.getHTML()),
  });
  uploadRef.current = async (file) => {
    setNote('Uploading picture…');
    try {
      const j = await api('/admin/media', { method: 'POST', form: { file } });
      editor.chain().focus().setImage({ src: j.item.url, alt: j.item.title }).run();
      setNote('');
    } catch (x) { setNote(x.message); }
  };
  const toggleHtml = () => {
    if (!editor) return;
    if (!htmlMode) { setHtml(editor.getHTML()); setHtmlMode(true); return; }
    editor.commands.setContent(html, { emitUpdate: true });
    setHtmlMode(false);
  };
  if (!editor) return <div className="muted">Loading editor…</div>;
  const words = editor.getText().trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="bed">
      <Toolbar editor={editor} onImage={() => setLibOpen(true)} htmlMode={htmlMode} toggleHtml={toggleHtml} />
      {htmlMode
        ? <textarea className="bed__html" value={html} onChange={(e) => setHtml(e.target.value)} spellCheck={false} aria-label="Article HTML" />
        : <EditorContent editor={editor} className="bed__area" />}
      <div className="bed__foot small muted">
        <span>{words} words · about {Math.max(1, Math.round(words / 200))} min read</span>
        {note && <span>{note}</span>}
        <span>Tip: paste text from Word or Google Docs. Headings, bold, lists and tables are kept. Press Ctrl+Shift+V to paste as plain text.</span>
      </div>
      {libOpen && <MediaModal onClose={() => setLibOpen(false)} onPick={(url, item) => { editor.chain().focus().setImage({ src: url, alt: item?.title || '' }).run(); setLibOpen(false); }} />}
    </div>
  );
}
