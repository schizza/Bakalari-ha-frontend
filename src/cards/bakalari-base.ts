export function registerCard(type: string, name: string, description: string) {
  const w = window as any;
  w.customCards = w.customCards || [];
  if (!w.customCards.some((c: any) => c?.type === type)) {
    w.customCards.push({ type, name, description, preview: false });
  }
}
