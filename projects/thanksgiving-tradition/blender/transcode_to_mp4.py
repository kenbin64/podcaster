"""Package the rendered Blender source as a Podcaster-ready MP4."""
import bpy
import os


HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
SOURCE = os.path.join(PROJECT, "thanksgiving-tradition-4k0001-0600.mkv")
AUDIO = os.path.join(PROJECT, "assets", "thanksgiving-score.wav")
OUTPUT = os.path.join(PROJECT, "thanksgiving-tradition-4k")
FPS = 24
WIDTH = 3840
HEIGHT = 2160
END_FRAME = 600


def main():
    if not os.path.isfile(SOURCE):
        raise FileNotFoundError(SOURCE)
    if not os.path.isfile(AUDIO):
        raise FileNotFoundError(AUDIO)

    scene = bpy.context.scene
    editor = scene.sequence_editor_create()
    strips = editor.strips
    strips.new_movie("Thanksgiving film", SOURCE, channel=1, frame_start=1)
    strips.new_sound("Podcaster original score", AUDIO, channel=2, frame_start=1)

    scene.frame_start = 1
    scene.frame_end = END_FRAME
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = WIDTH
    scene.render.resolution_y = HEIGHT
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.use_sequencer = True
    scene.render.use_compositing = False
    scene.render.image_settings.media_type = "VIDEO"
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.ffmpeg.ffmpeg_preset = "GOOD"
    scene.render.ffmpeg.audio_codec = "AAC"
    scene.render.ffmpeg.audio_bitrate = 192
    scene.render.ffmpeg.audio_mixrate = 48000
    scene.render.filepath = OUTPUT
    scene.render.use_file_extension = True

    bpy.ops.render.render(animation=True)
    print("Blender sequencer MP4 packaging finished: " + OUTPUT)


if __name__ == "__main__":
    main()
