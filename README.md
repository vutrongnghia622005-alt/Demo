# CXR Explorer

Interactive Vietnamese demo for MIP Topic 1. A static, dependency-free interface with four curated Montgomery images (two Normal, two TB), five methods, discrete parameter controls, ROI overlay, native-resolution metrics, normalized ROI histograms, CSV download and configuration links.

## Local preview

From this directory:

```sh
python3 -m http.server 8765 --directory dist
```

Open http://localhost:8765. Serve over HTTP; opening index.html directly cannot load JSON reliably.

## What the controls do

All combinations exposed by the UI are precomputed with `MIP/src/enhance.py` and `MIP/src/metrics.py`, using native-resolution images and manual lung masks. Controls select these actual results, rather than simulating image changes in JavaScript. There are 25 configurations per image, including the report defaults; HE has no parameter. The reset button restores the selected method's report parameters. Results outside those parameters are labeled as exploration.

Image PNGs are 1024-pixel previews, quantized for display only. Metrics and histograms are computed before preview resize/encoding. Quantization differences between the methods remain identical to the report. Full dataset evaluation is in the notebook; these four cases are illustrative, not a representative sample.

## Rebuild data

From the MIP project root:

```sh
python3 scripts/build_demo_assets.py
```

The asset builder requires the existing local dataset, OpenCV, NumPy and the project modules. It does not change raw images. `dist/assets/results.json` records source hashes, parameter grids, metrics, histograms and image dimensions. The static web app has no Python runtime or package installation requirement.

## Publishing

`dist/` can be hosted as a static site. `.openai/hosting.json` records the Sites project. The deployed Site starts owner-private; reviewers need an appropriate sharing setting before the link is submitted as a demo link. Do not claim that a private link is publicly accessible.

Source: NLM Montgomery County Chest X-ray Set; Jaeger et al. (2014). This is an image-processing teaching tool, not a diagnostic application.
