import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Com a 5173 ocupada, o Vite para com erro em vez de subir em outra porta:
    // a API só aceita login vindo de FRONTEND_URL (http://localhost:5173), e
    // em outra porta o login falharia com "Origem da requisição não permitida".
    strictPort: true,
    // Encaminha as chamadas /api para o backend, assim o front usa caminhos
    // relativos e não precisa saber a porta da API. Se a API estiver em outra
    // porta, suba o front com API_URL=http://localhost:PORTA.
    proxy: {
      '/api': process.env.API_URL || 'http://localhost:3001'
    }
  }
});
