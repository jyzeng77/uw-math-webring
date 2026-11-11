import { useState } from 'react';
import { type Member } from '../lib/members';
export default function EmbedBuilder({members}:{members:Member[]}) {
  const [id,setId] = useState(members[0]?.id ?? '');
  const [copied,setCopied] = useState('');
  const origin = window.location.origin;
  const markup = `<nav aria-label="Waterloo Math Webring">\n  <a href="${origin}/prev/${id}">← Previous</a>\n  <a href="${origin}/">Waterloo Math Webring</a>\n  <a href="${origin}/next/${id}">Next →</a>\n</nav>`;
  return <section id="embed" className="embed-section section-pad">
    <div><span className="eyebrow">03 / TAKE THE RING WITH YOU</span><h2>A small link.<br/>A larger community.</h2><p>Three ordinary links connect your site to the whole ring. No script, account, or framework required to display them.</p><p className="fine">This prototype uses fictional members. Registration and verification are planned; no applications are collected here.</p></div>
    <div className="embed-box"><label htmlFor="embed-member">Preview a member’s embed</label><select id="embed-member" value={id} onChange={event=>{setId(event.target.value);setCopied('');}}>{members.map(member=><option value={member.id} key={member.id}>{member.name} · sample</option>)}</select>
      <nav className="widget-preview" aria-label="Sample webring widget"><a href={`/prev/${id}`}>← Previous</a><a href="/">Math Webring</a><a href={`/next/${id}`}>Next →</a></nav>
      <pre><code>{markup}</code></pre><button className="button" onClick={async()=>{try {await navigator.clipboard.writeText(markup);setCopied('Copied HTML.');} catch {setCopied('Select and copy the HTML above.');}}}>Copy embed HTML ↗</button><span role="status" className="fine">{copied}</span>
      <p className="fine">Local preview links use this address. Before sharing an embed, generate it on the permanent deployed domain.</p>
    </div>
  </section>;
}
