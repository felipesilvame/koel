interface ScreenNames {
  Jam: true
}

interface SideSheetExtraTabNames {
  Jam: true
}

interface RouteNames {
  jam: true
  'jam.join': true
  'jam.static': true
}

declare module 'qrcode' {
  export function toDataURL(text: string, options?: { margin?: number; width?: number }): Promise<string>
}
