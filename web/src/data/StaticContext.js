import { createContext, useContext } from 'react'

/** static.json (names, costs, icons) shared with every component. */
export const StaticContext = createContext(null)

export function useStatic()
{
    return useContext(StaticContext)
}
