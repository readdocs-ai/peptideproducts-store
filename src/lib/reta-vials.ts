const retaVialRedirects = new Map(
  [10, 20, 40].map((size) => [
    `retatrutide-research-compound-${size}mg-vial`,
    `reta-research-compound-${size}mg-vial`,
  ]),
);

export function resolveRetaVialId(id: string) {
  return retaVialRedirects.get(id) ?? id;
}

export function isRetaVial(id: string) {
  return resolveRetaVialId(id).startsWith("reta-research-compound-");
}
