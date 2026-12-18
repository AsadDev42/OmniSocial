import React from "react"
import { renderToStaticMarkup as render } from "react-dom/server"
import { UsersRound, Laptop, BookOpen, CalendarCheck2, Clock3, FilePenLine, CircleCheck, AtSign, Plus, Inbox } from "lucide-react"
import { Button } from "./components/button"
import { Badge } from "./components/badge"
import { Input } from "./components/input"
import { Textarea } from "./components/textarea"
import { Card } from "./components/card"

// Leave sizing, wrapping, positioning, hidden states and native select arrows to the host.
const variants = [
  ["body .btn:not(.ghost), .site-press .editorial-header .editorial-open", <Button/>],
  ["body .ghost:not(.danger-text,.themebtn,.plain,[aria-pressed=true],.active,.is-active,[aria-current=true],:disabled)", <Button variant="outline"/>],
  ["body :is(input:not([type]),input:is([type=text],[type=url],[type=password],[type=email],[type=number],[type=search],[type=date],[type=time],[type=tel]),select)", <Input/>],
  ["body textarea", <Textarea/>],
  ["body :is(.workspace-surface,.panel,.composer-main,.entry-path,.tryit,.start-options>a,.pricing-decision,dialog.cmd,dialog.ask)", <Card/>],
  ["body :is(.badge.draft,.mod-badge:not(.ok,.warn,.accent,.danger),.badge.neutral)", <Badge variant="secondary"/>]
] as const

export const rules = variants.map(([selector, component]) => {
  const classes = render(component).match(/class="([^"]+)"/)![1].split(" ")
  const paint = classes.filter(c => /^(rounded-|shadow-|border|bg-|text-|font-|placeholder:|aria-invalid:|disabled:opacity|hover:|focus-visible:|transition-)/.test(c))
  return selector + " { @apply " + paint.join(" ").replaceAll("hover:bg-accent","hover:bg-ui-hover") + "; }"
}).join("\n")

function Illustration({local}: {local: boolean}) {
  const icon = local ? 7 : 8
  return <div className="entry-art" aria-hidden="true">
    <div className="entry-stack"><svg width="32" height="32"><use href={`vendor/design/workspace-icons.svg#i${icon}`}/></svg></div>
  </div>
}
export const entry = render(<div className="entry-layout">
  <h1 id="entry-title" tabIndex={-1}><span id="entry-context">Workspace</span></h1>
  <p className="entry-intro">Choose how you want to work.</p>
  <div className="entry-paths">
    <Card id="entry-local" className="entry-path">
      <Illustration local/>
      <div><h2>Plan on this device</h2><p className="sub" id="entry-local-note">No login. Draft locally and post manually.</p></div>
      <Button type="button" className="btn" id="entry-manual">Plan on this device</Button>
    </Card>
    <Card className="entry-path">
      <Illustration local={false}/>
      <div><h2 id="entry-workspace">Use a workspace</h2><p className="sub" id="entry-description"></p></div>
      <Button type="button" variant="outline" className="ghost" id="entry-start">Sign in or create account</Button>
    </Card>
  </div>
  <a className="plain" href="help.html"><svg width="16" height="16" aria-hidden="true"><use href="vendor/design/workspace-icons.svg#i9"/></svg>Setup guide</a>
</div>).replace(/class="[^"]*? (btn|ghost|entry-path)"/g,'class="$1"')
export const icons = [CalendarCheck2,Clock3,FilePenLine,CircleCheck,AtSign,Plus,Inbox,Laptop,UsersRound,BookOpen].map(Icon =>
  render(<Icon size={18} strokeWidth={1.7} aria-hidden="true"/>))
export { overview } from "./components/overview"
