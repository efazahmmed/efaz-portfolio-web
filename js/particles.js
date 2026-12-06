(function (global) {
  'use strict';

  var MAX_PARTICLES = 160;
  var BASE_PARTICLES = 96;

  function createParticleField(config) {
    var canvas = config && config.canvas;
    if (!canvas) throw new Error('Particle background canvas is missing.');

    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is unavailable for the particle background.');

    var motionPreference = global.matchMedia
      ? global.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    var lowPowerMode = Boolean(
      (global.matchMedia &&
        (global.matchMedia('(max-width: 760px)').matches ||
          global.matchMedia('(pointer: coarse)').matches)) ||
        (global.navigator.deviceMemory && global.navigator.deviceMemory <= 4) ||
        (global.navigator.hardwareConcurrency && global.navigator.hardwareConcurrency <= 4) ||
        (global.navigator.connection && global.navigator.connection.saveData)
    );
    var state = {
      density: lowPowerMode ? 0.7 : 1,
      motionScale: lowPowerMode ? 0.7 : 1,
      drift: true
    };
    var particles = [];
    var width = 1;
    var height = 1;
    var ratio = 1;
    var elapsed = 0;
    var lastFrameTime = 0;
    var frameId = null;
    var burstStrength = 0;
    var particleColor = global
      .getComputedStyle(document.documentElement)
      .getPropertyValue('--primary')
      .trim();

    function shouldAnimate() {
      return (
        !document.hidden &&
        !(motionPreference && motionPreference.matches) &&
        state.drift &&
        state.motionScale > 0
      );
    }

    function scheduleFrame() {
      if (frameId === null && shouldAnimate()) {
        frameId = global.requestAnimationFrame(drawFrame);
      }
    }

    function stopFrame() {
      if (frameId !== null) {
        global.cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    function createParticles() {
      var count = Math.max(
        18,
        Math.min(MAX_PARTICLES, Math.round(BASE_PARTICLES * state.density))
      );

      particles = Array.from({ length: count }, function () {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          radius: 0.7 + Math.random() * 1.15,
          opacity: 0.18 + Math.random() * 0.38,
          phase: Math.random() * Math.PI * 2
        };
      });
    }

    function resize() {
      width = Math.max(1, global.innerWidth);
      height = Math.max(1, global.innerHeight);
      ratio = Math.min(global.devicePixelRatio || 1, lowPowerMode ? 1 : 1.75);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      createParticles();
      drawFrame();
      scheduleFrame();
    }

    function drawFrame(timestamp) {
      frameId = null;
      if (document.hidden) return;

      var active = shouldAnimate();
      var delta = active && lastFrameTime
        ? Math.min(0.05, (timestamp - lastFrameTime) / 1000)
        : 0;
      lastFrameTime = timestamp || 0;
      elapsed += delta * state.motionScale;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = particleColor;

      particles.forEach(function (particle) {
        if (delta > 0) {
          particle.x += particle.vx * delta * state.motionScale;
          particle.y += particle.vy * delta * state.motionScale;

          if (particle.x < -4) particle.x = width + 4;
          if (particle.x > width + 4) particle.x = -4;
          if (particle.y < -4) particle.y = height + 4;
          if (particle.y > height + 4) particle.y = -4;

          if (burstStrength > 0) {
            var dx = particle.x - width * 0.5;
            var dy = particle.y - height * 0.5;
            var distance = Math.max(1, Math.sqrt(dx * dx + dy * dy));
            var impulse = burstStrength * 34 * delta;
            particle.x += (dx / distance) * impulse;
            particle.y += (dy / distance) * impulse;
          }
        }

        var twinkle = active ? 0.72 + Math.sin(elapsed * 1.4 + particle.phase) * 0.28 : 1;
        ctx.globalAlpha = particle.opacity * twinkle * 0.22;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = particle.opacity * twinkle;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      if (delta > 0) burstStrength = Math.max(0, burstStrength - delta * 1.4);
      scheduleFrame();
    }

    function setOptions(options) {
      options = options || {};
      if (typeof options.motionScale === 'number' && isFinite(options.motionScale)) {
        state.motionScale = Math.max(0, Math.min(2, options.motionScale));
      }
      if (typeof options.particleDensity === 'number' && isFinite(options.particleDensity)) {
        state.density = Math.max(0.3, Math.min(1.6, options.particleDensity));
        createParticles();
      }
      if (typeof options.drift === 'boolean') state.drift = options.drift;

      if (shouldAnimate()) {
        lastFrameTime = 0;
        scheduleFrame();
      } else {
        stopFrame();
        drawFrame();
      }
    }

    function emitPulse() {
      burstStrength = 1;
      scheduleFrame();
    }

    function reset() {
      burstStrength = 0;
      createParticles();
      lastFrameTime = 0;
      drawFrame();
      scheduleFrame();
    }

    global.addEventListener('resize', resize, { passive: true });
    global.addEventListener('portfolio-theme-change', function () {
      particleColor = global
        .getComputedStyle(document.documentElement)
        .getPropertyValue('--primary')
        .trim();
      if (!shouldAnimate()) drawFrame();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopFrame();
      } else {
        lastFrameTime = 0;
        drawFrame();
        scheduleFrame();
      }
    });

    if (motionPreference) {
      var onMotionPreferenceChange = function () {
        lastFrameTime = 0;
        drawFrame();
        scheduleFrame();
      };
      if (motionPreference.addEventListener) {
        motionPreference.addEventListener('change', onMotionPreferenceChange);
      } else if (motionPreference.addListener) {
        motionPreference.addListener(onMotionPreferenceChange);
      }
    }

    resize();

    return {
      mode: '2d-particles',
      lowPowerMode: lowPowerMode,
      setOptions: setOptions,
      emitPulse: emitPulse,
      reset: reset
    };
  }

  global.ParticleField = {
    create: createParticleField
  };
})(window);
