import type { DiagnosticStore } from '../contracts/types.ts'
export interface LoggingPool {
 connect(): Promise<{
  query(text:string,values?:any[]):Promise<{rows:any[];rowCount:number|null}>
  release(destroy?:boolean):void
 }>
}
export declare function createPostgresDiagnosticStore(pool:LoggingPool,capacity?:number):Promise<DiagnosticStore>
