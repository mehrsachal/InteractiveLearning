// Renders lesson text: an array of paragraphs with light inline markup:
// **bold**, *italic*, `code`. A paragraph starting with "- " lines becomes a list.

function inline(text) {
  const parts = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) parts.push(<strong key={k++} className="font-semibold text-stone-900">{t.slice(2, -2)}</strong>);
    else if (t.startsWith('`')) parts.push(<code key={k++} className="font-mono text-[0.9em] bg-stone-100 rounded px-1 py-0.5">{t.slice(1, -1)}</code>);
    else parts.push(<em key={k++}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function Inline({ text }) {
  return <>{inline(text)}</>;
}

export default function Prose({ paragraphs = [], className = '' }) {
  return (
    <div className={`space-y-4 text-[16.5px] leading-[1.75] text-stone-700 ${className}`}>
      {paragraphs.map((p, i) => {
        if (p.startsWith('- ')) {
          return (
            <ul key={i} className="list-disc pl-5 space-y-1.5">
              {p.split('\n').map((li, j) => (
                <li key={j}>{inline(li.replace(/^- /, ''))}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{inline(p)}</p>;
      })}
    </div>
  );
}
