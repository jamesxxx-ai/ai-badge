import { AsyncLocalStorage } from 'node:async_hooks';
export const refreshDeadline=new AsyncLocalStorage<number>();
export function remainingRefreshMs(){return (refreshDeadline.getStore()??Infinity)-Date.now();}
