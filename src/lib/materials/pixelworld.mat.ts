// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel world's materials (GLSL 3: the surface shaders write three textures at once). The
// uniforms in `shared` are one object each, used by several materials: the scene sets them
// once. The fragment shaders are edited live on the page ($lib/pixelworld/stages).
import { Color, GLSL3, Matrix4, ShaderMaterial, Vector2, Vector3 } from 'three';
import { LEVELS, rampColors } from '$lib/pixelworld/palettes';
import { SPRITES } from '$lib/pixelworld/sprites';
import { WIND_DIRECTION } from '$lib/pixelworld/weather';
import { FIELD } from '$lib/pixelworld/world';
import surfaceVertex from '$lib/shaders/pixelworld/surface-vrtx.glsl?raw';
import grassVertex from '$lib/shaders/pixelworld/grass-vrtx.glsl?raw';
import screenVertex from '$lib/shaders/pixelworld/screen-vrtx.glsl?raw';
import groundFragment from '$lib/shaders/pixelworld/ground-frag.glsl?raw';
import objectFragment from '$lib/shaders/pixelworld/object-frag.glsl?raw';
import grassFragment from '$lib/shaders/pixelworld/grass-frag.glsl?raw';
import lightFragment from '$lib/shaders/pixelworld/light-frag.glsl?raw';
import rainVertex from '$lib/shaders/pixelworld/rain-vrtx.glsl?raw';
import rainFragment from '$lib/shaders/pixelworld/rain-frag.glsl?raw';
import snowVertex from '$lib/shaders/pixelworld/snow-vrtx.glsl?raw';
import snowFragment from '$lib/shaders/pixelworld/snow-frag.glsl?raw';
import finalFragment from '$lib/shaders/pixelworld/final-frag.glsl?raw';

export const shared = {
	uTime: { value: 0 },
	uWind: { value: 0.5 },
	uWindDirection: { value: new Vector2(...WIND_DIRECTION) },
	uPicture: { value: new Vector2(1, 1) }, // the picture's size in its own pixels
	uTexSurface: { value: null },
	uTexNormal: { value: null },
	uTexPosition: { value: null },
	uTexSun: { value: null }
};

export const groundMaterial = new ShaderMaterial({
	glslVersion: GLSL3,
	vertexShader: surfaceVertex,
	fragmentShader: groundFragment
});

export const objectMaterial = new ShaderMaterial({
	glslVersion: GLSL3,
	vertexShader: surfaceVertex,
	fragmentShader: objectFragment
});

export const grassMaterial = new ShaderMaterial({
	glslVersion: GLSL3,
	vertexShader: grassVertex,
	fragmentShader: grassFragment,
	uniforms: {
		uTime: shared.uTime,
		uWind: shared.uWind,
		uWindDirection: shared.uWindDirection,
		uFlowers: { value: true },
		uQuads: { value: false },
		uSprites: { value: null },
		uSpriteCount: { value: SPRITES.length },
		uSpriteSize: { value: 1 }, // the scene sets it with uSprites
		uSpriteHeight: { value: 0.6 }, // in the world; the scene sets it so a sprite's pixel is a picture's
		uPicture: shared.uPicture
	}
});

/** What falls: drops or flakes; uAmount is how many of them, 0..1. */
const falling = (vertexShader: string, fragmentShader: string) =>
	new ShaderMaterial({
		glslVersion: GLSL3,
		vertexShader,
		fragmentShader,
		defines: { FIELD: FIELD.toFixed(1) },
		uniforms: {
			uTime: shared.uTime,
			uWind: shared.uWind,
			uWindDirection: shared.uWindDirection,
			uPicture: shared.uPicture,
			uAmount: { value: 0 }
		}
	});
export const rainMaterial = falling(rainVertex, rainFragment);
export const snowMaterial = falling(snowVertex, snowFragment);

export const lightMaterial = new ShaderMaterial({
	glslVersion: GLSL3,
	vertexShader: screenVertex,
	fragmentShader: lightFragment,
	defines: { LEVELS, RAMP_COLORS: rampColors().length },
	uniforms: {
		...shared,
		uRamps: { value: rampColors() },
		uSunDirection: { value: new Vector3(0, 1, 0) },
		uSunStrength: { value: 0.8 },
		uSunMatrix: { value: new Matrix4() },
		uAmbient: { value: 0.2 },
		uLitTint: { value: new Color(1, 1, 1) },
		uShadeTint: { value: new Color(1, 1, 1) },
		uClouds: { value: 0.4 },
		uCloudTime: { value: 0 }, // seconds, faster with the wind
		uWeatherTint: { value: new Color(1, 1, 1) },
		uWet: { value: 0 },
		uSnowCover: { value: 0 },
		uFlash: { value: 0 },
		uLampPosition: { value: new Vector3() },
		uLampStrength: { value: 0 }
	}
});

export const finalMaterial = new ShaderMaterial({
	glslVersion: GLSL3,
	vertexShader: screenVertex,
	fragmentShader: finalFragment,
	defines: { LEVELS },
	uniforms: {
		...shared,
		uTexLight: { value: null },
		uScreen: { value: new Vector2(1, 1) }, // in screen pixels
		uPixel: { value: 4 }, // screen pixels per picture pixel
		uShift: { value: new Vector2() }, // the camera's rest within a picture pixel
		uEye: { value: new Vector3() },
		uForward: { value: new Vector3() },
		uBackground: { value: new Color(0, 0, 0) },
		uStage: { value: 0 }
	}
});
