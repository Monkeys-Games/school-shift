import os
import sys
import tempfile

TILE_TOOLS = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(TILE_TOOLS)
ROOT = os.path.dirname(os.path.dirname(TOOLS))
sys.path.insert(0, TOOLS)
sys.path.insert(0, TILE_TOOLS)

from grid_kit import build_aseprite, export_atlas
import futuro_machines as mc
import futuro_rooftop as rt
import futuro_tiles as ft

SOURCE_DIR = os.path.join(ROOT, 'art', 'source', 'tiles')
ATLAS_DIR = os.path.join(ROOT, 'public', 'assets', 'atlases')
WORK_DIR = os.path.join(tempfile.gettempdir(), 'school_shift_futuro_tiles')
TILE = ft.TILE
STATIC = 1000
NEON_FRAME_MS = 120
BEACON_FRAME_MS = 90
MACHINE_FRAME_MS = 180
EMBLEM_FRAME_MS = 110
VENT_FRAME_MS = 140

TILESETS = {
    'ts03_terreno_futuro': {'size': (TILE, TILE), 'tags': {
        'ts03_piso': [
            rt.wet_slab(rt.SLAB_LAYOUTS[0], 1),
            rt.wet_slab(rt.SLAB_LAYOUTS[1], 2, reflection='5'),
            rt.wet_slab(rt.SLAB_LAYOUTS[2], 3, reflection='!'),
            rt.wet_slab(rt.SLAB_LAYOUTS[3], 4),
        ],
        'ts03_piso_sombra': [rt.wet_shadow(True, False), rt.wet_shadow(False, True), rt.wet_shadow(True, True)],
        'ts03_ceu': [rt.sky(30), rt.sky(31), rt.sky(32)],
        'ts03_abismo': [rt.city_below(20), rt.city_below(21), rt.city_below(22)],
        'ts03_neon_h': [mc.neon_strip(False)],
        'ts03_neon_v': [mc.neon_strip(True)],
        'ts03_neon_canto': [mc.neon_corner(0), mc.neon_corner(1), mc.neon_corner(2), mc.neon_corner(3)],
        'ts03_neon_seta': [mc.neon_arrow()],
    }},
    'ts04_cidade_futuro': {'size': (TILE, TILE), 'tags': {
        'ts04_predio': [rt.facade(40), rt.facade(41), rt.facade(42), rt.facade(43)],
        'ts04_predio_topo': [rt.roof_top(44), rt.roof_top(45)],
        'ts04_parapeito': [rt.parapet(46), rt.parapet(47)],
        'ts04_parapeito_topo': [rt.ledge(48), rt.ledge(49)],
    }},
    'pr02_props_futuro': {'size': (TILE, TILE), 'tags': {
        'pr02_pedras': [rt.ac_unit(50), rt.ac_unit(51)],
        'pr02_feno': [rt.planter()],
        'pr02_caixote': [ft.cargo_box()],
        'pr02_barril': [rt.hazard_barrier()],
        'pr02_pilar_topo': [rt.sign_pylon_top()],
        'pr02_pilar_corpo': [rt.sign_pylon_body()],
    }},
    'pr06_decoracao_futuro': {'size': (TILE, TILE), 'tags': {
        'pr06_tocha_idle': (rt.neon_post_frames(), NEON_FRAME_MS),
        'pr06_braseiro_idle': (ft.alarm_beacon_frames(), BEACON_FRAME_MS),
        'pr06_tocha_apagada': [ft.broken_lamp()],
        'pr06_estandarte': list(ft.holo_halves()),
        'pr06_estandarte_rasgado': list(ft.holo_halves(glitched=True)),
        'pr06_pedrinhas': [ft.screws(61), ft.screws(62)],
        'pr06_musgo': [ft.circuit_trace(63), ft.circuit_trace(64)],
        'pr06_teia': [ft.cable_corner(False), ft.cable_corner(True)],
        'pr06_giz': [ft.neon_doodle(0), ft.neon_doodle(1), ft.neon_doodle(2)],
        'pr06_poca': [ft.coolant_puddle()],
        'pr06_rachadura': [ft.panel_crack(65), ft.panel_crack(66)],
        'pr06_entulho': [ft.drone_parts(67)],
        'pr06_correntes': [ft.cable_bundle()],
        'pr06_garras': [ft.laser_scorch()],
        'pr06_ossos': [ft.robot_parts(81), ft.robot_parts(82)],
        'pr06_cranio': [ft.robot_head()],
        'pr06_mancha': [ft.oil_stain(83)],
        'pr06_velas': [ft.floor_beacons()],
        'pr06_tapete': [ft.floor_runway('top'), ft.floor_runway('bottom')],
    }},
    'pr08_maquinas_futuro': {'size': (TILE, TILE * 2), 'tags': {
        'pr08_gerador_idle': (mc.generator_frames(), MACHINE_FRAME_MS),
        'pr08_venda_idle': (mc.vending_frames(), MACHINE_FRAME_MS),
        'pr08_servidor_idle': (mc.server_frames(), MACHINE_FRAME_MS),
    }},
    'pr09_chao_futuro': {'size': (mc.EMBLEM, mc.EMBLEM), 'tags': {
        'pr09_emblema_idle': (mc.emblem_frames(), EMBLEM_FRAME_MS),
    }},
    'pr10_vapor_futuro': {'size': (TILE, TILE), 'tags': {
        'pr10_vapor_idle': (mc.vent_frames(), VENT_FRAME_MS),
    }},
    'pr07_portas_futuro': {'size': (TILE, TILE * 2), 'tags': {
        'pr07_porta_fechada': [ft.door(False)],
        'pr07_porta_aberta': [ft.door(True)],
    }},
}


def main():
    os.makedirs(SOURCE_DIR, exist_ok=True)
    for name, spec in TILESETS.items():
        tags = {tag: frames if isinstance(frames, tuple) else (frames, STATIC) for tag, frames in spec['tags'].items()}
        source = build_aseprite(os.path.join(WORK_DIR, name), os.path.join(SOURCE_DIR, f'{name}.aseprite'), spec['size'], tags)
        export_atlas([source], os.path.join(ATLAS_DIR, f'{name}.png'), os.path.join(ATLAS_DIR, f'{name}.json'))
    print('built', len(TILESETS), 'futuro tilesets')


main()
