import React from "react"
import { renderToStaticMarkup } from "react-dom/server"

type SurfaceProps = React.PropsWithChildren<{
  heading: string
  title: string
  variant: "next" | "actions" | "secondary"
  description?: React.ReactNode
  action?: React.ReactNode
}>

function Surface({heading,title,variant,description,action,children}: SurfaceProps) {
  return <section className={`workspace-surface workspace-${variant}`} aria-labelledby={heading}>
    <div className="workspace-surface-head">
      <div><h2 id={heading}>{title}</h2>{description}</div>{action}
    </div>
    {children}
  </section>
}

const statuses = [
  ["draft","Open drafts","Finish a caption or add a date"],
  ["review","In review","See posts waiting for a decision"],
  ["ready","Marked ready","Check the delivery path"]
] as const

function QueueAction({item: [view,label,hint]}: {item: typeof statuses[number]}) {
  return <button type="button" data-queue-view={view}>
    <span><b>{label}</b><small>{hint}</small></span><span aria-hidden="true">→</span>
  </button>
}

export const overview = renderToStaticMarkup(<>
  <Surface variant="next" heading="next-posts-title" title="Next in your queue"
    description={<p>Open a draft or review a post</p>}
    action={<button type="button" className="plain" data-queue-view="all">View queue</button>}>
    <div className="list" id="dash-next"/>
  </Surface>
  <Surface variant="actions" heading="workspace-actions-title" title="Post status">
    <div className="workspace-action-list">
      {statuses.map(item=><QueueAction key={item[0]} item={item}/>)}
    </div>
  </Surface>
  <div className="workspace-setup" id="onboard"/>
  <Surface variant="secondary" heading="follow-up-title" title="Follow-ups due"
    description={<p>See who needs a reply</p>}
    action={<button type="button" className="plain" data-outreach-due="">View due</button>}>
    <div className="list" id="dash-due"/>
    <h3 className="sectitle">Outreach status</h3><div className="list" id="dash-outreach"/>
  </Surface>
  <Surface variant="secondary" heading="followers-title" title="Followers by platform"
    description={<p id="overview-analytics-source"/>}
    action={<button type="button" className="plain" id="overview-metrics">Record metrics</button>}>
    <div id="dash-chart"/>
  </Surface>
</>).replaceAll("</section>", "</section>\n").replaceAll("><section", ">\n<section")
