(function () {
  'use strict'

  var vertexSource = 'attribute vec2 position; void main(){ gl_Position=vec4(position,0.0,1.0); }'
  var fragmentSource = [
    'precision mediump float;',
    'uniform vec2 iResolution;',
    'uniform float iTime;',
    'uniform sampler2D iChannel0;',
    'const float AUDIO_SENSITIVITY = 3.2;',
    'float squared(float value){return value*value;}',
    'float getAmp(float frequency){return texture2D(iChannel0,vec2(clamp(frequency/512.0,0.0,1.0),0.0)).r;}',
    'float getWeight(float f){return (getAmp(f-2.0)+getAmp(f-1.0)+getAmp(f+2.0)+getAmp(f+1.0)+getAmp(f))/5.0;}',
    'void main(){',
    ' vec2 uvTrue=gl_FragCoord.xy/iResolution;',
    ' vec2 uv=-1.0+2.0*uvTrue;',
    ' float lineIntensity=0.0;',
    ' float glowWidth=0.0;',
    ' vec3 color=vec3(0.0);',
    ' for(float i=0.0;i<5.0;i++){',
    '  uv.y += 0.2*sin(uv.x+i/7.0-iTime*0.6);',
    '  float audioWave=texture2D(iChannel0,vec2(uvTrue.x,1.0)).r-0.5;',
    '  float Y=uv.y+getWeight(squared(i)*20.0)*AUDIO_SENSITIVITY*audioWave;',
    '  lineIntensity=0.4+squared(1.6*abs(mod(uvTrue.x+i/1.3+iTime,2.0)-1.0));',
    '  glowWidth=abs(lineIntensity/(150.0*max(abs(Y),0.001)));',
    '  if(i<0.5){',
    '   color+=vec3(glowWidth*(2.0+tan(iTime*0.13)),glowWidth*(2.0-sin(iTime*0.23)),glowWidth*(2.0-tan(iTime*0.19)));',
    '  }else if(i<1.5){',
    '   color+=vec3(glowWidth*(2.0+sin(iTime*0.13)),glowWidth*(2.0-sin(iTime*0.01)),glowWidth*(2.0-cos(iTime*0.01)));',
    '  }else if(i<2.5){',
    '   color+=vec3(glowWidth*(2.0+cos(iTime*0.13)),glowWidth*(2.0-sin(iTime*0.23)),glowWidth*(2.0-cos(iTime*0.19)));',
    '  }else{',
    '   color+=vec3(glowWidth*0.5*(2.0+tan(iTime*0.13)),glowWidth*0.5*(2.0-sin(iTime*0.23)),glowWidth*0.5*(2.0-cos(iTime*0.19)));',
    '  }',
    ' }',
    ' gl_FragColor=vec4(color,1.0);',
    '}'
  ].join('\n')

  var canvas
  var gl
  var program
  var analyser
  var frequency
  var waveform
  var channelTexture
  var audioContext
  var startedAt = performance.now()
  var lastFrame = 0

  function compile(type, source) {
    var shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
    return shader
  }

  function initCanvas() {
    canvas = document.createElement('canvas')
    canvas.id = 'plp-audio-background'
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block'
    var wrapper = document.getElementById('swagWrapper')
    if (!wrapper) return false
    wrapper.insertBefore(canvas, wrapper.firstChild)
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false })
    if (!gl) {
      canvas.style.background = 'radial-gradient(ellipse at center, #15385f, #071a3d 72%)'
      return false
    }
    try {
      program = gl.createProgram()
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource))
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      var buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW)
      var position = gl.getAttribLocation(program, 'position')
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
      channelTexture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, channelTexture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.uniform1i(gl.getUniformLocation(program, 'iChannel0'), 0)
      gl.uniform2f(gl.getUniformLocation(program, 'iResolution'), canvas.width, canvas.height)
      return true
    } catch (error) {
      console.warn('[PLP-BG] Shader initialization failed:', error.message)
      return false
    }
  }

  function connectGameAudio(game) {
    try {
      var context = game && game.sound && game.sound.context
      var master = game && game.sound && (game.sound.masterGain || game.sound.masterGainNode)
      if (!context || !master || context === audioContext) return
      var nextAnalyser = context.createAnalyser()
      nextAnalyser.fftSize = 1024
      nextAnalyser.smoothingTimeConstant = 0.82
      master.disconnect()
      master.connect(nextAnalyser)
      nextAnalyser.connect(context.destination)
      audioContext = context
      analyser = nextAnalyser
      frequency = new Uint8Array(analyser.frequencyBinCount)
      waveform = new Uint8Array(analyser.fftSize)
    } catch (error) {
      analyser = null
    }
  }

  function resize() {
    if (!canvas || !gl) return
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    var width = Math.max(1, Math.floor(canvas.clientWidth * dpr))
    var height = Math.max(1, Math.floor(canvas.clientHeight * dpr))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
      gl.uniform2f(gl.getUniformLocation(program, 'iResolution'), width, height)
    }
  }

  function render(now) {
    requestAnimationFrame(render)
    var plp = window.__PLP
    if (plp && plp.game) connectGameAudio(plp.game)
    if (!gl || !program) return
    resize()
    if (analyser) {
      analyser.getByteFrequencyData(frequency)
      analyser.getByteTimeDomainData(waveform)
    } else {
      frequency = frequency || new Uint8Array(512)
      waveform = waveform || new Uint8Array(1024)
      frequency.fill(0)
      waveform.fill(128)
    }
    var pixels = new Uint8Array(512 * 2)
    for (var i = 0; i < 512; i++) {
      pixels[i] = frequency[Math.min(i, frequency.length - 1)] || 0
      pixels[512 + i] = waveform[Math.floor(i * waveform.length / 512)] || 128
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, channelTexture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 512, 2, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, pixels)
    gl.uniform1f(gl.getUniformLocation(program, 'iTime'), (now - startedAt) / 1000)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
    lastFrame = now
  }

  document.addEventListener('pointerdown', function () {
    if (audioContext && audioContext.state === 'suspended') audioContext.resume().catch(function () {})
  }, { passive: true })
  document.addEventListener('DOMContentLoaded', function () {
    if (initCanvas()) requestAnimationFrame(render)
  })
})()
