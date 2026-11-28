import { useState } from "react";
import { MessageCircle, Music, Music2, Settings2, Sparkles, Volume1, VolumeX } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { audio, useAudioPrefs } from "@/audio/useAudio";
import { QUALITY_LABELS, saveQuality, type Quality } from "@/config/quality";
import { setUi, useUi } from "@/store/experience";

function Eq({ on }: { on: boolean }) {
  return (
    <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
      {[0, 0.25, 0.5, 0.15].map((d, i) => (
        <span
          key={i}
          className={`w-[2px] rounded-full bg-current ${on ? "eq-bar" : ""}`}
          style={{ height: on ? "100%" : "30%", animationDelay: `${d}s` }}
        />
      ))}
    </span>
  );
}

/** Audio controls + visual quality, bottom-left. */
export default function AudioDock() {
  const prefs = useAudioPrefs();
  const quality = useUi((s) => s.quality);
  const webgl = useUi((s) => s.webgl);
  const [open, setOpen] = useState(false);

  const setQuality = (q: Quality) => {
    audio.play("select");
    saveQuality(q);
    setUi({ quality: q });
  };

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-1 rounded-full border border-white/10 bg-black/45 p-1 text-white backdrop-blur-md sm:bottom-6 sm:left-6">
      <button
        type="button"
        onClick={() => audio.setMusicEnabled(!prefs.music)}
        className={`flex h-10 items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors ${prefs.music ? "bg-white/10" : "text-white/55 hover:text-white"}`}
        aria-pressed={prefs.music}
        aria-label={prefs.music ? "Turn music off" : "Turn music on"}
        title={prefs.music ? "Music on" : "Music off"}
      >
        {prefs.music ? <Music2 size={16} /> : <Music size={16} />}
        <Eq on={prefs.music && audio.isStarted} />
      </button>
      <button
        type="button"
        onClick={() => audio.setSfxEnabled(!prefs.sfx)}
        className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${prefs.sfx ? "bg-white/10" : "text-white/55 hover:text-white"}`}
        aria-pressed={prefs.sfx}
        aria-label={prefs.sfx ? "Turn sound effects off" : "Turn sound effects on"}
        title={prefs.sfx ? "Sound effects on" : "Sound effects off"}
      >
        <Sparkles size={16} />
      </button>

      <Popover open={open} onOpenChange={(o) => (setOpen(o), audio.play(o ? "open" : "close"))}>
        <PopoverTrigger asChild>
          <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full text-white/75 hover:text-white" aria-label="Audio and display settings">
            <Settings2 size={16} />
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" className="w-72 rounded-2xl border-white/10 bg-[#0a0d15]/95 p-5 text-white backdrop-blur-xl">
          <p className="eyebrow mb-3">Volume</p>
          <div className="flex items-center gap-3">
            {prefs.volume === 0 ? <VolumeX size={16} aria-hidden /> : <Volume1 size={16} aria-hidden />}
            <Slider
              value={[Math.round(prefs.volume * 100)]}
              max={100}
              step={1}
              onValueChange={(v) => audio.setVolume(v[0] / 100)}
              aria-label="Master volume"
            />
            <span className="mono w-9 text-right text-xs text-white/60">{Math.round(prefs.volume * 100)}</span>
          </div>
          <p className="mt-2 text-xs text-white/45">Music and effects are independent — mute either one with the buttons.</p>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.voice}
            onClick={() => audio.setVoiceEnabled(!prefs.voice)}
            className="mt-4 flex w-full items-center justify-between rounded-xl bg-white/5 px-3 py-2.5 text-sm hover:bg-white/10"
          >
            <span className="flex items-center gap-2">
              <MessageCircle size={15} aria-hidden /> Character voice
            </span>
            <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${prefs.voice ? "accent-bg" : "bg-white/20"}`}>
              <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${prefs.voice ? "translate-x-4" : ""}`} />
            </span>
          </button>

          <p className="eyebrow mb-3 mt-6">Visual quality</p>
          <div className="grid gap-1.5" role="radiogroup" aria-label="Visual quality">
            {(["high", "balanced", "performance", "off"] as Quality[]).map((q) => {
              const disabled = q !== "off" && !webgl;
              return (
                <button
                  key={q}
                  type="button"
                  role="radio"
                  aria-checked={quality === q}
                  disabled={disabled}
                  onClick={() => setQuality(q)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors disabled:opacity-40 ${
                    quality === q ? "bg-white text-black" : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  {QUALITY_LABELS[q]}
                  {quality === q && <span className="mono text-[10px] uppercase tracking-widest">Active</span>}
                </button>
              );
            })}
          </div>
          {!webgl && <p className="mt-2 text-xs text-white/45">WebGL is not available on this device, so the classic layout is shown.</p>}
        </PopoverContent>
      </Popover>
    </div>
  );
}
