export type EntityType =
  | "individual"
  | "outlet"
  | "podcast"
  | "institute"
  | "advocacy"
  | "union"
  | "think-tank"

export type Cluster =
  | "bubble-econ"
  | "harm-ethics"
  | "tech-skeptic"
  | "x-risk"
  | "labor"
  | "copyright"

export interface Source {
  url: string
  title: string
  publisher?: string
}

export interface Affiliation {
  label: string
  entityId?: string
  source?: Source
}

export interface Funding {
  source: string
  note?: string
  citation?: Source
}

export interface Reach {
  metric: string
  value: string
  source?: Source
}

export interface Entity {
  id: string
  name: string
  type: EntityType
  cluster: Cluster
  bio: string
  positions: string[]
  affiliations: Affiliation[]
  funding: Funding[]
  reach: Reach[]
  connections: string[]
  sources: Source[]
}

export interface ClusterMeta {
  id: Cluster
  label: string
  color: string
  description: string
}
