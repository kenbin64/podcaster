import bpy
import math
import os
import wave


HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(HERE)
IMAGE_PATH = os.path.join(PROJECT, "assets", "thanksgiving-table.png")
AUDIO_PATH = os.path.join(PROJECT, "assets", "thanksgiving-score.wav")
BLEND_PATH = os.path.join(PROJECT, "blender", "thanksgiving-tradition.blend")
VIDEO_PATH = os.path.join(PROJECT, "thanksgiving-tradition-4k.mp4")
VIDEO_BASE_PATH = os.path.splitext(VIDEO_PATH)[0]
PREVIEW_PATH = os.path.join(PROJECT, "blender", "thanksgiving-preview.png")

FPS = 24
BASE_DURATION = 25.0
WIDTH = 3840
HEIGHT = 2160


def audio_duration(path):
    try:
        with wave.open(path, "rb") as f:
            return f.getnframes() / float(f.getframerate())
    except Exception:
        return None


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in list(bpy.data.materials):
        if block.users == 0:
            bpy.data.materials.remove(block)
    for block in list(bpy.data.cameras):
        if block.users == 0:
            bpy.data.cameras.remove(block)


def make_plate(image):
    aspect = image.size[0] / image.size[1]
    plane_w = 16.0
    plane_h = plane_w / aspect
    mesh = bpy.data.meshes.new("Thanksgiving painting plate")
    mesh.from_pydata(
        [(-plane_w / 2, -plane_h / 2, 0), (plane_w / 2, -plane_h / 2, 0),
         (plane_w / 2, plane_h / 2, 0), (-plane_w / 2, plane_h / 2, 0)],
        [],
        [(0, 1, 2, 3)],
    )
    mesh.update()
    uv = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_index, coord in zip(poly.loop_indices, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            uv.data[loop_index].uv = coord

    obj = bpy.data.objects.new("Family table - painted key art", mesh)
    bpy.context.collection.objects.link(obj)

    mat = bpy.data.materials.new("Warm painted realism")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Linear"
    tex.extension = "CLIP"
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Strength"].default_value = 0.92
    output = nodes.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(tex.outputs["Color"], emission.inputs["Color"])
    mat.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    obj.data.materials.append(mat)
    return obj


def emission_material(name, color, strength=0.8):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = (*color, 1.0)
    emission.inputs["Strength"].default_value = strength
    output = nodes.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return mat


def make_text(camera, body, name, font, size, x, y, z, color, strength=1.0, extrude=0.003):
    curve = bpy.data.curves.new(name, type="FONT")
    curve.body = body
    curve.size = size
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.extrude = extrude
    curve.bevel_depth = 0.001
    curve.bevel_resolution = 2
    if font:
        curve.font = font
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.parent = camera
    obj.location = (x, y, z)
    obj.data.materials.append(emission_material(name + " - antique gold", color, strength))
    return obj


def key_scale(obj, frame, value):
    obj.scale = (value, value, value)
    obj.keyframe_insert(data_path="scale", frame=frame)


def set_smooth_keys(obj):
    if not obj.animation_data or not obj.animation_data.action:
        return
    action = obj.animation_data.action
    if not hasattr(action, "fcurves"):
        return
    for fc in action.fcurves:
        for key in fc.keyframe_points:
            key.interpolation = "BEZIER"


def leaf_mesh(name):
    points = [
        (0.00, -0.47), (0.07, -0.17), (0.32, -0.31), (0.24, -0.03),
        (0.49, 0.04), (0.23, 0.16), (0.32, 0.43), (0.04, 0.27),
        (-0.02, 0.49), (-0.16, 0.23), (-0.43, 0.35), (-0.27, 0.08),
        (-0.50, -0.05), (-0.20, -0.12), (-0.12, -0.45),
    ]
    verts = [(x, y, 0) for x, y in points] + [(0, 0, 0)]
    center = len(points)
    faces = [(center, i, (i + 1) % len(points)) for i in range(len(points))]
    mesh = bpy.data.meshes.new(name + " shape")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    return mesh


def make_falling_leaves(camera, end_frame):
    colors = [
        (0.84, 0.28, 0.075),
        (0.98, 0.58, 0.12),
        (0.71, 0.20, 0.045),
    ]
    starts = [(-7.0, 4.8), (7.1, 3.8), (-6.4, 1.2), (6.5, 4.6), (7.3, 0.0)]
    for i, (sx, sy) in enumerate(starts):
        mesh = leaf_mesh("Autumn leaf %02d" % (i + 1))
        obj = bpy.data.objects.new("Autumn leaf %02d" % (i + 1), mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = camera
        obj.location = (sx, sy, -9.5 - (i % 2) * 0.15)
        size = 0.34 + 0.07 * (i % 3)
        obj.scale = (size, size, size)
        obj.rotation_euler[2] = i * 0.83
        obj.data.materials.append(emission_material("Maple leaf %02d" % (i + 1), colors[i % 3], 0.62))
        start = 1 + i * 47
        finish = min(end_frame - 1, start + 185)
        obj.location = (sx, sy, -9.5 - (i % 2) * 0.15)
        obj.keyframe_insert(data_path="location", frame=start)
        obj.location = (sx + (-0.55 if i % 2 else 0.48), sy - 8.8, -9.5 - (i % 2) * 0.15)
        obj.keyframe_insert(data_path="location", frame=finish)
        obj.rotation_euler[2] = i * 0.83 + math.pi * (1 if i % 2 else -1)
        obj.keyframe_insert(data_path="rotation_euler", frame=finish)
        set_smooth_keys(obj)


def add_camera(scene, end_frame):
    cam_data = bpy.data.cameras.new("Thanksgiving cinema camera")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 16.0
    cam_data.lens = 48
    cam = bpy.data.objects.new("Thanksgiving cinema camera", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = (0, 0, 20)
    cam.rotation_euler = (0, 0, 0)
    scene.camera = cam

    shots = [
        (1,   0.00,  0.00, 16.0),
        (74,  0.15,  0.04, 15.2),
        (112, 0.18,  0.10, 11.8),
        (174, 0.16,  0.02, 10.6),
        (216, -3.15, -1.15, 10.8),
        (278, -2.85, -0.82, 10.3),
        (326, 3.05,  0.03, 10.8),
        (394, 2.85,  0.00, 10.3),
        (444, 0.25,  0.00, 15.2),
        (end_frame, 0.00, 0.00, 16.0),
    ]
    for frame, x, y, scale in shots:
        cam.location = (x, y, 20)
        cam.keyframe_insert(data_path="location", frame=frame)
        cam.data.ortho_scale = scale
        cam.data.keyframe_insert(data_path="ortho_scale", frame=frame)
    set_smooth_keys(cam)
    return cam


def add_title(camera, end_frame):
    font_path = r"C:\Windows\Fonts\georgiaz.ttf"
    small_font_path = r"C:\Windows\Fonts\georgiai.ttf"
    font = bpy.data.fonts.load(font_path) if os.path.exists(font_path) else None
    small_font = bpy.data.fonts.load(small_font_path) if os.path.exists(small_font_path) else font
    main = make_text(
        camera, "Happy Thanksgiving", "Thanksgiving closing title",
        font, 0.88, 0, -3.05, -10, (1.0, 0.86, 0.60), 1.0,
    )
    dedication = make_text(
        camera, "WITH LOVE, FROM OUR FAMILY TO YOURS", "Closing dedication",
        small_font, 0.22, 0, -3.83, -10.01, (1.0, 0.93, 0.78), 0.9, 0.0,
    )
    for obj in (main, dedication):
        key_scale(obj, 1, 0.001)
        key_scale(obj, max(1, end_frame - 110), 0.001)
        key_scale(obj, max(1, end_frame - 88), 1.0)
        key_scale(obj, end_frame - 28, 1.0)
        key_scale(obj, end_frame, 0.001)
        set_smooth_keys(obj)


def add_audio(scene):
    if not os.path.isfile(AUDIO_PATH):
        print("No Podcaster soundtrack WAV found; rendering picture-only MP4.")
        return
    editor = scene.sequence_editor_create()
    strip = editor.strips.new_sound(
        name="Podcaster original geometry score",
        filepath=AUDIO_PATH,
        channel=1,
        frame_start=1,
    )
    strip.volume = 0.88
    strip.sound.filepath = AUDIO_PATH
    print("Added soundtrack: " + AUDIO_PATH)


def configure_render(scene, end_frame):
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = WIDTH
    scene.render.resolution_y = HEIGHT
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = end_frame
    scene.render.filepath = VIDEO_PATH
    scene.render.use_file_extension = True
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.ffmpeg.ffmpeg_preset = "GOOD"
    scene.render.ffmpeg.audio_codec = "AAC"
    scene.render.ffmpeg.audio_bitrate = 192
    scene.render.ffmpeg.gopsize = FPS * 2
    scene.render.ffmpeg.use_max_b_frames = True
    scene.render.use_sequencer = True
    scene.render.use_compositing = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0
    scene.view_settings.gamma = 1
    scene.render.threads_mode = "AUTO"
    if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
        scene.eevee.taa_render_samples = 16


def main():
    if not os.path.isfile(IMAGE_PATH):
        raise FileNotFoundError(IMAGE_PATH)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    image = bpy.data.images.load(IMAGE_PATH, check_existing=True)
    make_plate(image)

    scene = bpy.context.scene
    duration = audio_duration(AUDIO_PATH)
    end_frame = max(600, int(math.ceil(duration * FPS))) if duration else int(BASE_DURATION * FPS)
    configure_render(scene, end_frame)
    cam = add_camera(scene, end_frame)
    add_title(cam, end_frame)
    make_falling_leaves(cam, end_frame)
    add_audio(scene)
    scene.frame_set(1)
    bpy.context.view_layer.objects.active = scene.camera
    preview = os.environ.get("THANKSGIVING_PREVIEW", "") == "1"
    if preview:
        scene.render.resolution_percentage = 25
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = PREVIEW_PATH
        scene.frame_set(max(1, end_frame - 60))
        bpy.ops.render.render(write_still=True)
    else:
        scene.render.resolution_percentage = 100
        scene.render.image_settings.media_type = "VIDEO"
        scene.render.image_settings.file_format = "FFMPEG"
        scene.render.ffmpeg.format = "MPEG4"
        scene.render.image_settings.color_mode = "RGB"
        scene.render.filepath = VIDEO_BASE_PATH
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    if not preview:
        bpy.ops.render.render(animation=True)
        if not os.path.isfile(VIDEO_PATH):
            ranged_output = VIDEO_BASE_PATH + f"{scene.frame_start:04d}-{scene.frame_end:04d}.mp4"
            if os.path.isfile(ranged_output):
                os.replace(ranged_output, VIDEO_PATH)
        print("Rendered 4K Thanksgiving video: " + VIDEO_PATH)


if __name__ == "__main__":
    main()
