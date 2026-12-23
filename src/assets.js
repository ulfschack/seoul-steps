// Resolve bundled assets for localhost and GitHub Pages project subdirectories.
export const assetUrl=path=>`${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
