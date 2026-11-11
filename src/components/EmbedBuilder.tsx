import { useState } from 'react';
import { type Member } from '../lib/members';

export default function EmbedBuilder({ members }: { members: Member[] }) {
  const [id, setId] = useState(members[0]?.id ?? '');
  const [copied, setCopied] = useState('');
  const origin = window.location.origin;
  const markup = `<nav aria-label="Waterloo Math Webring">\n  <a href="${origin}/prev/${id}">← Previous</a>\n  <a href="${origin}/">Waterloo Math Webring</a>\n  <a href="${origin}/next/${id}">Next →</a>\n</nav>`;

  return <section id="embed">
    <p>Add these links to your website. Membership changes update the destinations automatically.</p>
    <label htmlFor="embed-member">Sample member </label>
    <select id="embed-member" value={id} onChange={event => { setId(event.target.value); setCopied(''); }}>
      {members.map(member => <option value={member.id} key={member.id}>{member.name}</option>)}
    </select>
    <nav className="widget-preview" aria-label="Sample webring widget">
      <a href={`/prev/${id}`}>← Previous</a>{' · '}
      <a href="/">Math Webring</a>{' · '}
      <a href={`/next/${id}`}>Next →</a>
    </nav>
    <pre><code>{markup}</code></pre>
    <button onClick={async () => {
      try { await navigator.clipboard.writeText(markup); setCopied('Copied HTML.'); }
      catch { setCopied('Select and copy the HTML above.'); }
    }}>Copy HTML</button>{' '}<span role="status">{copied}</span>
    <p className="note">Generate the embed on the permanent domain before sharing it.</p>
  </section>;
}
