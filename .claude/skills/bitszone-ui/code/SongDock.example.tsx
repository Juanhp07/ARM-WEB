// Extracto de AlbumView: dock de la portada (corazon, descargar, mas). Adapta variables y handlers.
              {/* Actions — bottom-right of the sleeve */}
              <div className="relative lg:absolute lg:-bottom-4 lg:-right-2 mt-5 lg:mt-0 flex items-center justify-center gap-1.5 p-1.5 rounded-full overflow-hidden isolate [&>*:not(:first-child)]:relative [&>*:not(:first-child)]:z-10 bg-black/20 hover:bg-black/15 backdrop-blur-2xl backdrop-saturate-[1.8] border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_16px_40px_rgba(0,0,0,0.35)] w-max left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 z-20 transition-all">
                {/* Frosted liquid glass refraction underlay */}
                <span aria-hidden="true" className="absolute inset-0 z-0 pointer-events-none overflow-hidden rounded-[inherit]">
                  {currentCover ? (
                    <>
                      <img
                        src={currentCover}
                        alt=""
                        className="hidden lg:block absolute -right-2 -bottom-4 w-[clamp(160px,min(27vw,calc(100dvh-450px)),500px)] aspect-square max-w-none object-cover blur-xl saturate-[2.2] brightness-[0.85] opacity-80"
                      />
                      <img
                        src={currentCover}
                        alt=""
                        className="lg:hidden absolute inset-0 w-full h-full object-cover blur-xl saturate-[2.2] brightness-[0.85] opacity-80"
                      />
                    </>
                  ) : null}
                  <span className="absolute inset-0 bg-[radial-gradient(120%_160%_at_50%_0%,rgba(255,255,255,0.14),rgba(255,255,255,0.03))]" />
                </span>
                {/* always "play it all": pause/resume lives in the player and in the playing row, so this one never changes meaning */}
                <button
                  className="h-12 pl-4 pr-5 rounded-full flex items-center gap-2 bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-xl border border-white/30 hover:border-white/50 shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-all duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 cursor-pointer text-white text-sm font-semibold whitespace-nowrap"
                  onClick={() => {
                    if (album.tracks && album.tracks.length > 0) {
                      playback.playAlbum(album, isSongRadio ? activeTrack ?? undefined : undefined);
                      onFollowPlaying?.();
                    }
                  }}
                  title={isSongRadio ? "Reproducir esta canción y las similares" : "Reproducir todo el álbum desde el inicio"}
                  aria-label={isSongRadio ? "Reproducir canción y similares" : "Reproducir todo el álbum"}
                >
                  {isLoading && isAlbumActive ? (
                    <Loader2 className="w-5 h-5 animate-spin text-white/95" aria-label="Cargando canción" />
                  ) : (
                    <Play className="w-5 h-5 text-white/95 fill-white/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]" aria-hidden="true" />
                  )}
                  {isSongRadio ? 'Reproducir' : 'Reproducir todo'}
                </button>
                <button
                  onClick={() => {
                    if ((album as any)?.isSongRadio && album.tracks?.[0]) {
                      toggleFavorite(album.tracks[0], album);
                    } else {
                      toggleFavoriteAlbum(album);
                    }
                  }}
                  className={`${isPlaylist ? 'hidden' : ''} group/favbtn w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 cursor-pointer ${
                    ((album as any)?.isSongRadio && album.tracks?.[0] ? isFavorite(album.tracks[0].id) : isEntireAlbumFavorited)
                      ? 'text-[#c084fc] hover:text-[#d8b4fe]'
                      : 'text-white/75 hover:text-white'
                  }`}
                  title={
                    ((album as any)?.isSongRadio && album.tracks?.[0] ? isFavorite(album.tracks[0].id) : isEntireAlbumFavorited)
                      ? "Quitar de favoritos"
                      : "Añadir a favoritos"
                  }
                  aria-label={
                    ((album as any)?.isSongRadio && album.tracks?.[0] ? isFavorite(album.tracks[0].id) : isEntireAlbumFavorited)
                      ? "Quitar de favoritos"
                      : "Añadir a favoritos"
                  }
                >
                  {((album as any)?.isSongRadio && album.tracks?.[0] ? isFavorite(album.tracks[0].id) : isEntireAlbumFavorited) ? (
                    <>
                      <Heart className="w-5 h-5 block group-hover/favbtn:hidden" fill="currentColor" aria-hidden="true" />
                      <HeartOff className="w-5 h-5 hidden group-hover/favbtn:block" aria-hidden="true" />
                    </>
                  ) : (
                    <Heart className="w-5 h-5" fill="none" aria-hidden="true" />
                  )}
                </button>
                <button
                  className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/15 text-white/75 hover:text-white transition-colors disabled:hover:bg-transparent disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 cursor-pointer"
                  onClick={() => {
                    if (isDownloadingAlbum) {
                      setShowCancelConfirm(true);