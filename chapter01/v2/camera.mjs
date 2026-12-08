export const NEUTRAL_CAMERA_ANGLES = new Set(['frontal', 'Augenhöhe']);

export function cameraCoupling(scene) {
  return (scene.panels || [])
    .filter((panel) => !NEUTRAL_CAMERA_ANGLES.has(panel.camera?.angle))
    .map((panel) => {
      const layer = (panel.layers || []).find((candidate) => candidate.type === 'camera');
      return {
        panel: panel.id,
        contractAngle: panel.camera?.angle || null,
        layerId: layer?.id || null,
        layerAngle: layer?.angle || null,
        mode: layer?.mode || null,
        foreground: layer?.foreground ?? null,
        band: layer?.band ?? null,
        strength: layer?.strength ?? null,
      };
    });
}

export function missingCameraLayers(coupling) {
  return coupling.filter((entry) => !entry.layerId || entry.layerAngle !== entry.contractAngle || !entry.mode);
}
