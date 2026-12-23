// Speech recognition in a worker, so the page stays responsive. The model is downloaded once from Hugging Face
// and kept in the browser cache. The audio never leaves the device.
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers';

env.allowLocalModels = false;

const MODEL = 'onnx-community/whisper-tiny_timestamped';

let asr: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
const files = new Map<string, { loaded: number; total: number }>();

function load() {
  asr ??= pipeline('automatic-speech-recognition', MODEL, {
    // an 8-bit encoder garbles tiny's output (it loops on one phrase); a full-size encoder with an 8-bit decoder
    // transcribes cleanly at about 65 MB
    dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' },
    device: 'wasm',
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status !== 'progress' || !p.file) return;
      files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
      let loaded = 0, total = 0;
      for (const f of files.values()) (loaded += f.loaded), (total += f.total);
      self.postMessage({ type: 'download', loaded, total });
    },
  }) as Promise<AutomaticSpeechRecognitionPipeline>;
  asr.catch(() => (asr = null));
  return asr;
}

self.onmessage = async (e: MessageEvent<{ audio: Float32Array }>) => {
  try {
    const run = await load();
    self.postMessage({ type: 'listening' });
    const out = (await run(e.data.audio, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 })) as {
      text: string;
      chunks?: { text: string; timestamp: [number, number | null] }[];
    };
    const words = (out.chunks ?? []).map((c) => ({ text: c.text.trim(), start: c.timestamp[0], end: c.timestamp[1] ?? c.timestamp[0] + 0.3 }));
    self.postMessage({ type: 'done', text: out.text, words });
  } catch (err) {
    self.postMessage({ type: 'error', message: (err as Error).message || String(err) });
  }
};
