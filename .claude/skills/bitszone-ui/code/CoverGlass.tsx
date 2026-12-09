/** The cover-tinted liquid glass of the song dock. Pair with these classes on the (relative) container. */
export const coverGlass = 'overflow-hidden isolate bg-black/20 hover:bg-black/15 backdrop-blur-2xl backdrop-saturate-[1.2] border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_16px_40px_rgba(0,0,0,0.35)]';

export const CoverGlassFill = ({ cover }: { cover: string }) => (
  <span aria-hidden="true" className="absolute inset-0 z-0 pointer-events-none overflow-hidden rounded-[inherit]">
    {cover && <img src={cover} alt="" className="absolute -inset-1/4 w-[150%] h-[150%] max-w-none object-cover blur-xl saturate-[1.2] brightness-[0.7] opacity-55" />}
    <span className="absolute inset-0 bg-[radial-gradient(120%_160%_at_50%_0%,rgba(255,255,255,0.14),rgba(255,255,255,0.03))]" />
  </span>
);
