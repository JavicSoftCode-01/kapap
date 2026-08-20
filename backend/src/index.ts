import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

import authRoutes from './routes/auth.routes';
import proveedoresRoutes from './routes/proveedores.routes';
import clientesRoutes from './routes/clientes.routes';
import marcasRoutes from './routes/marcas.routes';
import metodosPagoRoutes from './routes/metodospago.routes';
import productosRoutes from './routes/productos.routes';
import kardexRoutes from './routes/kardex.routes';
import serviciosRoutes from './routes/servicios.routes';
import cajasRoutes from './routes/cajas.routes';
import ventasRoutes from './routes/ventas.routes';
import empleadosRoutes from './routes/empleados.routes';
import nominaRoutes from './routes/nomina.routes';
import reportesRoutes from './routes/reportes.routes';

import { antiSqlInjection } from './middlewares/antiSqlInjection.middleware';

app.use(cors());
app.use(express.json());
app.use(antiSqlInjection);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/proveedores', proveedoresRoutes);
app.use('/api/v1/clientes', clientesRoutes);
app.use('/api/v1/marcas', marcasRoutes);
app.use('/api/v1/metodos-pago', metodosPagoRoutes);
app.use('/api/v1/productos', productosRoutes);
app.use('/api/v1/kardex', kardexRoutes);
app.use('/api/v1/servicios', serviciosRoutes);
app.use('/api/v1/cajas', cajasRoutes);
app.use('/api/v1/ventas', ventasRoutes);
app.use('/api/v1/empleados', empleadosRoutes);
app.use('/api/v1/nomina', nominaRoutes);
app.use('/api/v1/reportes', reportesRoutes);

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
