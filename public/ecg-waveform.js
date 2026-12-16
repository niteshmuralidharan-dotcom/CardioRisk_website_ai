(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CardioRiskWaveform = api;
})(globalThis, function () {
  // Synthetic P-QRS-T-shaped teaching signal; not derived from any measured ECG.
  function amplitudeAtPhase(phase) {
    const p = ((phase % 1) + 1) % 1;
    const gaussian = (center, width, height) => height * Math.exp(-0.5 * ((p - center) / width) ** 2);
    return gaussian(0.19, 0.035, 0.12)
      + gaussian(0.355, 0.012, -0.15)
      + gaussian(0.375, 0.008, 0.92)
      + gaussian(0.398, 0.014, -0.26)
      + gaussian(0.66, 0.065, 0.28);
  }
  function phaseAtSeconds(seconds, beatsPerMinute) {
    return (((seconds * beatsPerMinute / 60) % 1) + 1) % 1;
  }
  return { amplitudeAtPhase, phaseAtSeconds };
});
