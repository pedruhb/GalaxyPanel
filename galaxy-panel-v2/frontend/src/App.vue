<template>
  <div id="app" class="stars-background">
    <div class="stars-layer"></div>
    <div class="stars-layer stars-layer-2"></div>
    <div class="stars-layer stars-layer-3"></div>
    
    <div class="gradient-overlay"></div>
    
    <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; position: relative; z-index: 10;">
      <div style="max-width: 400px; width: 100%; position: relative; z-index: 11;">
        <div style="background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.2); border-radius: 20px; padding: 30px;">

          <div style="text-align: center; margin-bottom: 30px;">
            <div style="width: 80px; height: 80px; background: linear-gradient(45deg, #667eea, #764ba2); border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
              <i class="fas fa-rocket" style="color: white; font-size: 30px;"></i>
            </div>
            <h2 style="color: white; font-size: 24px; margin: 0;">
              Galaxy<span style="color: #a855f7;">Panel</span>
            </h2>
            <p style="color: rgba(255,255,255,0.8); margin: 10px 0 0;">Portal de Administração Cósmica</p>
          </div>

          <form @submit.prevent="handleLogin" style="display: flex; flex-direction: column; gap: 20px;">
            <div>
              <label style="color: white; display: block; margin-bottom: 8px; font-weight: 600;">
                <i class="fas fa-user-astronaut" style="margin-right: 8px; color: #a855f7;"></i>
                Usuário Cósmico
              </label>
              <input
                v-model="form.usuario"
                type="text"
                required
                @blur="validateUsuario"
                @input="clearFieldError('usuario')"
                :style="{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(255,255,255,0.1)',
                  border: errors.usuario ? '1px solid rgba(239, 68, 68, 0.8)' : '1px solid rgba(168, 85, 247, 0.5)',
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: '16px',
                  transition: 'all 0.3s'
                }"
                placeholder="Digite seu usuário galáctico"
              >
              <div v-if="errors.usuario" style="color: #fca5a5; font-size: 12px; margin-top: 5px;">
                <i class="fas fa-exclamation-circle" style="margin-right: 5px;"></i>
                {{ errors.usuario }}
              </div>
            </div>

            <div>
              <label style="color: white; display: block; margin-bottom: 8px; font-weight: 600;">
                <i class="fas fa-key" style="margin-right: 8px; color: #a855f7;"></i>
                Senha Estelar
              </label>
              <input
                v-model="form.senha"
                type="password"
                required
                @blur="validateSenha"
                @input="clearFieldError('senha')"
                :style="{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(255,255,255,0.1)',
                  border: errors.senha ? '1px solid rgba(239, 68, 68, 0.8)' : '1px solid rgba(168, 85, 247, 0.5)',
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: '16px',
                  transition: 'all 0.3s'
                }"
                placeholder="Digite sua senha cósmica"
              >
              <div v-if="errors.senha" style="color: #fca5a5; font-size: 12px; margin-top: 5px;">
                <i class="fas fa-exclamation-circle" style="margin-right: 5px;"></i>
                {{ errors.senha }}
              </div>
              <div v-if="form.senha && !errors.senha" style="color: #86efac; font-size: 12px; margin-top: 5px;">
                <i class="fas fa-check-circle" style="margin-right: 5px;"></i>
                Senha válida
              </div>
            </div>

            <button
              type="submit"
              :disabled="loading"
              style="width: 100%; padding: 14px; background: linear-gradient(45deg, #667eea, #764ba2); color: white; border: none; border-radius: 12px; font-weight: bold; cursor: pointer; transition: all 0.3s;"
              :style="{ opacity: loading ? '0.5' : '1' }"
            >
              <span v-if="loading">
                <i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i>
                Conectando à Galáxia...
              </span>
              <span v-else>
                <i class="fas fa-rocket-launch" style="margin-right: 8px;"></i>
                Iniciar Jornada
              </span>
            </button>
          </form>

          <div v-if="errorMessage" style="margin-top: 20px; padding: 12px; background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.5); border-radius: 12px; color: #fca5a5;">
            <i class="fas fa-exclamation-triangle" style="margin-right: 8px;"></i>
            {{ errorMessage }}
          </div>

          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.2);">
            <p style="color: rgba(255,255,255,0.6); font-size: 12px;">
              <i class="fas fa-shield-alt" style="margin-right: 6px; color: #a855f7;"></i>
              Portal Seguro GalaxyServers v2.0
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const errors = ref({
  usuario: '',
  senha: ''
})
const form = ref({
  usuario: '',
  senha: ''
})

// Validação de usuário
const validateUsuario = () => {
  const usuario = form.value.usuario.trim()
  
  if (!usuario) {
    errors.value.usuario = 'O usuário é obrigatório'
    return false
  }
  
  if (usuario.length < 3) {
    errors.value.usuario = 'O usuário deve ter pelo menos 3 caracteres'
    return false
  }
  
  if (usuario.length > 20) {
    errors.value.usuario = 'O usuário deve ter no máximo 20 caracteres'
    return false
  }
  
  if (!/^[a-zA-Z0-9_]+$/.test(usuario)) {
    errors.value.usuario = 'O usuário deve conter apenas letras, números e underscore'
    return false
  }
  
  errors.value.usuario = ''
  return true
}

// Validação de senha
const validateSenha = () => {
  const senha = form.value.senha
  
  if (!senha) {
    errors.value.senha = 'A senha é obrigatória'
    return false
  }
  
  if (senha.length < 6) {
    errors.value.senha = 'A senha deve ter pelo menos 6 caracteres'
    return false
  }
  
  if (senha.length > 50) {
    errors.value.senha = 'A senha deve ter no máximo 50 caracteres'
    return false
  }
  
  errors.value.senha = ''
  return true
}

// Limpar erro de campo específico
const clearFieldError = (field: 'usuario' | 'senha') => {
  errors.value[field] = ''
}

// Validação geral antes de submeter
const validateForm = () => {
  const usuarioValid = validateUsuario()
  const senhaValid = validateSenha()
  return usuarioValid && senhaValid
}

const handleLogin = async () => {
  if (loading.value) return

  // Validar formulário antes de enviar
  if (!validateForm()) {
    errorMessage.value = 'Por favor, corrija os erros no formulário'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    // Simulação de login cósmico
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Simular validação básica
    if (form.value.usuario && form.value.senha) {
      // Simular sucesso
      localStorage.setItem('auth_token', 'galaxy_token_admin')
      localStorage.setItem('user', JSON.stringify({
        type: 'admin',
        usuario: form.value.usuario,
        galaxy_level: 'commander'
      }))

      // Redirecionar para dashboard
      router.push('/admin/dashboard')
    } else {
      throw new Error('Credenciais cósmicas inválidas')
    }
  } catch (error) {
    errorMessage.value = 'Credenciais cósmicas inválidas. Tente novamente.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  console.log('🌌 GalaxyServers Admin Portal Loaded!')
})
</script>

<style>
.galaxy-gradient {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #1a1a2e 100%);
  box-shadow: 0 0 20px rgba(102, 126, 234, 0.3);
}

#app {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  min-height: 100vh;
  position: relative;
}

/* Efeitos especiais para o tema galáxia */
@keyframes galaxy-float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

@keyframes galaxy-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.galaxy-gradient:hover {
  animation: galaxy-float 2s ease-in-out infinite;
}

.galaxy-bg {
  background: radial-gradient(ellipse at center, #667eea 0%, #764ba2 50%, #1a1a2e 100%);
}

/* Fundo estrelado animado */
.stars-background {
  position: relative;
  overflow: hidden;
  min-height: 100vh;
  background: #0a0a1a;
}

.stars-layer {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
  background-image: 
    radial-gradient(3px 3px at 20px 30px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 60px 70px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 90px 40px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 130px 80px, rgba(255,255,255,0.9), transparent),
    radial-gradient(3px 3px at 160px 30px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 200px 50px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 240px 90px, rgba(255,255,255,0.9), transparent),
    radial-gradient(1px 1px at 280px 20px, rgba(255,255,255,0.95), transparent),
    radial-gradient(3px 3px at 320px 60px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 360px 100px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 400px 40px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 440px 80px, rgba(255,255,255,0.9), transparent),
    radial-gradient(3px 3px at 480px 10px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 520px 70px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 560px 30px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 600px 90px, rgba(255,255,255,0.9), transparent),
    radial-gradient(3px 3px at 640px 50px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 680px 20px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 720px 60px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 100px 15px, rgba(255,255,255,0.9), transparent),
    radial-gradient(2px 2px at 180px 55px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 260px 95px, rgba(255,255,255,0.95), transparent),
    radial-gradient(3px 3px at 340px 35px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 420px 75px, rgba(255,255,255,0.9), transparent),
    radial-gradient(1px 1px at 500px 5px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 580px 45px, rgba(255,255,255,0.95), transparent),
    radial-gradient(1px 1px at 660px 85px, rgba(255,255,255,1), transparent),
    radial-gradient(3px 3px at 740px 25px, rgba(255,255,255,0.9), transparent);
  background-repeat: repeat;
  background-size: 1200px 800px;
  animation: twinkle 8s ease-in-out infinite;
  opacity: 1;
}

.stars-layer-2 {
  background-image: 
    radial-gradient(2px 2px at 50px 20px, rgba(168, 85, 247, 1), transparent),
    radial-gradient(1px 1px at 150px 60px, rgba(139, 92, 246, 0.9), transparent),
    radial-gradient(2px 2px at 250px 100px, rgba(124, 58, 237, 1), transparent),
    radial-gradient(1px 1px at 350px 40px, rgba(168, 85, 247, 0.8), transparent),
    radial-gradient(2px 2px at 450px 80px, rgba(139, 92, 246, 1), transparent),
    radial-gradient(1px 1px at 550px 20px, rgba(124, 58, 237, 0.9), transparent),
    radial-gradient(2px 2px at 650px 60px, rgba(168, 85, 247, 1), transparent),
    radial-gradient(1px 1px at 750px 100px, rgba(139, 92, 246, 0.8), transparent),
    radial-gradient(2px 2px at 100px 50px, rgba(168, 85, 247, 0.9), transparent),
    radial-gradient(1px 1px at 200px 80px, rgba(139, 92, 246, 1), transparent),
    radial-gradient(2px 2px at 300px 30px, rgba(124, 58, 237, 0.9), transparent),
    radial-gradient(1px 1px at 400px 70px, rgba(168, 85, 247, 1), transparent),
    radial-gradient(2px 2px at 500px 10px, rgba(139, 92, 246, 0.8), transparent),
    radial-gradient(1px 1px at 600px 90px, rgba(124, 58, 237, 1), transparent);
  background-size: 1200px 800px;
  animation: twinkle 6s ease-in-out infinite;
  animation-delay: 1s;
  opacity: 0.9;
}

.stars-layer-3 {
  background-image: 
    radial-gradient(2px 2px at 100px 50px, rgba(59, 130, 246, 0.9), transparent),
    radial-gradient(1px 1px at 300px 90px, rgba(37, 99, 235, 1), transparent),
    radial-gradient(2px 2px at 500px 30px, rgba(59, 130, 246, 0.8), transparent),
    radial-gradient(1px 1px at 700px 70px, rgba(37, 99, 235, 1), transparent),
    radial-gradient(2px 2px at 150px 25px, rgba(59, 130, 246, 1), transparent),
    radial-gradient(1px 1px at 250px 75px, rgba(37, 99, 235, 0.9), transparent),
    radial-gradient(2px 2px at 450px 15px, rgba(59, 130, 246, 0.9), transparent),
    radial-gradient(1px 1px at 550px 85px, rgba(37, 99, 235, 1), transparent);
  background-size: 1200px 800px;
  animation: twinkle 10s ease-in-out infinite;
  animation-delay: 2s;
  opacity: 0.8;
}

@keyframes twinkle {
  0%, 100% { 
    opacity: 0.8;
    transform: scale(1);
  }
  25% { 
    opacity: 1;
    transform: scale(1.1);
  }
  50% { 
    opacity: 0.6;
    transform: scale(0.9);
  }
  75% { 
    opacity: 0.9;
    transform: scale(1.05);
  }
}

.gradient-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, rgba(15, 15, 35, 0.85) 0%, rgba(26, 26, 46, 0.85) 50%, rgba(22, 33, 62, 0.85) 100%);
  pointer-events: none;
  z-index: 2;
}

/* Gradientes personalizados */
.gradient-purple {
  background: linear-gradient(135deg, #667eea, #764ba2);
}

.gradient-indigo {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
}

.gradient-cosmic {
  background: linear-gradient(135deg, #1e1b4b, #312e81, #4c1d95);
}

/* Efeitos de hover */
.hover-lift:hover {
  transform: translateY(-2px);
  transition: transform 0.3s ease;
}

.glow-effect {
  box-shadow: 0 0 20px rgba(139, 92, 246, 0.3);
}

.glow-effect:hover {
  box-shadow: 0 0 30px rgba(139, 92, 246, 0.5);
}
</style>
