"""Cuts the street recordings into loops and single horns.

  python3 tools/sounds/cut.py FOLDER_OF_MP3S src/assets/sounds

The recordings are CC0 previews from freesound.org, named by their number; CREDITS.md lists each one. Needs ffmpeg, numpy and scipy.
The app joins the ends of each loop itself, so a loop here only has to be steady.
"""
import subprocess
import sys

import numpy as np
from scipy import signal

RATE = 32000
# name: recording, start and end in seconds, lowest pitch kept, highest pitch kept, kind
CUTS = {
    'street-1': (585731, 6.0, 40.0, 60, 9000, 'loop'), 'street-2': (585731, 62.0, 98.0, 60, 9000, 'loop'), 'street-3': (585570, 14.0, 38.0, 70, 7000, 'loop'),
    'engine-auto': (353664, 86.0, 95.5, 50, 9000, 'loop'), 'engine-bike': (510231, 4.0, 14.0, 35, 9000, 'loop'), 'engine-bus': (540398, 5.0, 14.0, 30, 7000, 'loop'),
    'horn-1': (723808, 10.85, 11.75, 500, 9000, 'once'), 'horn-2': (723808, 13.65, 14.75, 500, 9000, 'once'), 'horn-3': (723808, 16.1, 16.65, 500, 9000, 'once'), 'horn-4': (723808, 18.5, 19.0, 500, 9000, 'once'), 'horn-5': (723808, 21.8, 22.15, 500, 9000, 'once'),
}


def load(path):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f')


def quiet_bed(x, bed, amount=1.6):
    """Takes the steady street noise out from behind a horn."""
    F, T, S = signal.stft(x, RATE, nperseg=1024, noverlap=768)
    level = np.median(np.abs(signal.stft(bed, RATE, nperseg=1024, noverlap=768)[2]), axis=1)[:, None]
    keep = np.clip(1 - amount * level / np.maximum(np.abs(S), 1e-9), 0.04, 1)
    return signal.istft(S * keep, RATE, nperseg=1024, noverlap=768)[1][:len(x)]


for name, (n, a, b, lo, hi, kind) in CUTS.items():
    full = load(f'{sys.argv[1]}/{n}.mp3')
    x = full[int(a * RATE):int(b * RATE)].copy()
    x = signal.sosfilt(signal.butter(3, [lo, hi], 'band', fs=RATE, output='sos'), x)
    if kind == 'once':
        bed = signal.sosfilt(signal.butter(3, [lo, hi], 'band', fs=RATE, output='sos'), full[int(8 * RATE):int(10 * RATE)])
        x = quiet_bed(x, bed)
        n0, n1 = int(0.01 * RATE), int(0.09 * RATE)
        x[:n0] *= np.linspace(0, 1, n0)
        x[-n1:] *= np.linspace(1, 0, n1) ** 2
    else:      # even out slow swells, so that nothing gives the loop away
        env = np.sqrt(signal.sosfiltfilt(signal.butter(1, 0.25 if name.startswith('street') else 1.2, fs=RATE, output='sos'), x ** 2).clip(1e-9))
        env = np.maximum(env, 0.4 * np.median(env))
        x = x * (np.median(env) / env) ** 0.8
    x = x / np.percentile(np.abs(x), 99.95) * 0.7
    raw = np.clip(x, -0.98, 0.98).astype('f').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k' if kind == 'loop' else '72k', f'{sys.argv[2]}/{name}.mp3'], input=raw, check=True)
    print(name, round(len(x) / RATE, 1), 's, loudness', round(float(np.sqrt((x ** 2).mean())), 3))
