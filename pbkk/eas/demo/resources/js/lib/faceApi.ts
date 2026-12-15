import * as faceapi from '@vladmandic/face-api';

let modelsLoaded = false;

export async function ensureFaceModelsLoaded(): Promise<void> {
    if (modelsLoaded) return;

    const modelUrl = '/models/face-api';
    await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelUrl),
        faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl),
    ]);

    modelsLoaded = true;
}

export interface CapturedFaceResult {
    descriptor: number[];
    snapshotBase64: string;
    qualityScore: number;
}

export async function captureFaceFromVideo(videoEl: HTMLVideoElement): Promise<CapturedFaceResult> {
    await ensureFaceModelsLoaded();

    const detection = await faceapi
        .detectSingleFace(videoEl, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 }))
        .withFaceLandmarks(true)
        .withFaceDescriptor();

    if (!detection) {
        throw new Error('Wajah tidak terdeteksi dengan jelas. Pastikan pencahayaan cukup dan wajah menghadap kamera.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth || 480;
    canvas.height = videoEl.videoHeight || 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    }

    const score = Math.round((detection.detection.score || 0.85) * 1000) / 10;

    return {
        descriptor: Array.from(detection.descriptor),
        snapshotBase64: canvas.toDataURL('image/jpeg', 0.82),
        qualityScore: score,
    };
}
