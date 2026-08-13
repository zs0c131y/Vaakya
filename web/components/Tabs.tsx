"use client"

import { useState, type ReactNode } from "react"

export type TabItem = {
  key: string
  label: string
  icon?: React.ComponentType<{ size?: number; className?: string }>
  content: ReactNode
}

export default function Tabs({ tabs, defaultTab }: { tabs: TabItem[]; defaultTab?: string }) {
  const [active, setActive] = useState(defaultTab || tabs[0]?.key)
  const activeTab = tabs.find((tab) => tab.key === active) || tabs[0]

  return (
    <div>
      <div role="tablist" aria-label="Settings sections" className="flex gap-1.5 overflow-x-auto rounded-el border border-line-faint bg-card p-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={tab.key === activeTab?.key}
            onClick={() => setActive(tab.key)}
            className={`flex h-10 shrink-0 items-center gap-2 rounded-[9px] px-4 text-sm font-bold transition ${
              tab.key === activeTab?.key ? "bg-terra text-white" : "text-taupe hover:bg-oat hover:text-espresso"
            }`}
          >
            {tab.icon && <tab.icon size={15} />}
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-5">
        {activeTab?.content}
      </div>
    </div>
  )
}
