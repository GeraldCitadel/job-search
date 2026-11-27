export interface NormalizedJob {
    title: string
    company: string
    locationRaw: string
    description: string
    url: string
    source: string
    salary?: string
}


export interface JobResponse {
    id: string
    title: string
    company: string
    locationRaw: string
    description: string
    url: string
    source: string
    salary?: string
    locationType: string
    matchScore: number 
    status: string
}