// jsdom ships no types and @types/jsdom is not installed; the scoring scripts need only this much.
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string);
    window: { DOMParser: typeof DOMParser };
  }
}
