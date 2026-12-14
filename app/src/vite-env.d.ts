/// <reference types="vite/client" />

interface Window {
  AtlasAndroid?: { share(text: string): void; printPage(paper: string): void; saveMap(name: string): void; saveJson(name: string, content: string): void };
}
