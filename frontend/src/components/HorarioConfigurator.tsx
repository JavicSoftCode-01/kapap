import React from 'react';
import { Check, Clock } from 'lucide-react';

export interface HorarioDia {
  dia_semana: number; // 1 = Lunes, ..., 7 = Domingo
  hora_entrada: string;
  hora_salida: string;
  activo: boolean;
}

interface Props {
  horarios: HorarioDia[];
  onChange: (horarios: HorarioDia[]) => void;
}

const DIAS = [
  { id: 1, label: 'Lunes' },
  { id: 2, label: 'Martes' },
  { id: 3, label: 'Miércoles' },
  { id: 4, label: 'Jueves' },
  { id: 5, label: 'Viernes' },
  { id: 6, label: 'Sábado' },
  { id: 7, label: 'Domingo' },
];

export const HorarioConfigurator: React.FC<Props> = ({ horarios, onChange }) => {
  const handleToggleDia = (diaId: number) => {
    const existing = horarios.find((h) => h.dia_semana === diaId);
    if (existing?.activo) {
      onChange(horarios.map((h) => (h.dia_semana === diaId ? { ...h, activo: false } : h)));
    } else if (existing) {
      onChange(horarios.map((h) => (h.dia_semana === diaId ? { ...h, activo: true } : h)));
    } else {
      // Add new
      const newHorarios = [...horarios, { dia_semana: diaId, hora_entrada: '08:00', hora_salida: '17:00', activo: true }];
      onChange(newHorarios.sort((a, b) => a.dia_semana - b.dia_semana));
    }
  };

  const handleChangeHora = (diaId: number, field: 'hora_entrada' | 'hora_salida', value: string) => {
    onChange(
      horarios.map((h) => {
        if (h.dia_semana === diaId) {
          return { ...h, [field]: value };
        }
        return h;
      })
    );
  };

  return (
    <div className="space-y-3 bg-[#0B1120] p-4 rounded-xl border border-white/5">
      <div className="flex items-center gap-2 mb-2">
        <Clock className="w-5 h-5 text-orange-500" />
        <h4 className="text-sm font-medium text-white">Configuración de Horario Semanal</h4>
      </div>
      <p className="text-xs text-white/50 mb-3">
        Selecciona los días y el rango de horas de la jornada. El almuerzo incluido no se descontará.
      </p>

      <div className="space-y-2">
        {DIAS.map((dia) => {
          const hor = horarios.find((h) => h.dia_semana === dia.id);
          const isActivo = hor?.activo ?? false;

          return (
            <div key={dia.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5 transition-colors hover:bg-white/10">
              <div
                className="flex items-center gap-3 cursor-pointer select-none w-32"
                onClick={() => handleToggleDia(dia.id)}
              >
                <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isActivo ? 'bg-orange-500 border-orange-500' : 'border-white/20'}`}>
                  {isActivo && <Check className="w-3.5 h-3.5 text-white" />}
                </div>
                <span className={`text-sm ${isActivo ? 'text-white' : 'text-white/60'}`}>{dia.label}</span>
              </div>

              {isActivo && hor && (
                <div className="flex items-center gap-3 ml-8 sm:ml-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/40">De:</span>
                    <input
                      type="time"
                      value={hor.hora_entrada}
                      onChange={(e) => handleChangeHora(dia.id, 'hora_entrada', e.target.value)}
                      className="bg-[#0B1120] border border-white/10 text-white text-sm rounded-lg px-2 py-1.5 focus:border-orange-500 outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/40">A:</span>
                    <input
                      type="time"
                      value={hor.hora_salida}
                      onChange={(e) => handleChangeHora(dia.id, 'hora_salida', e.target.value)}
                      className="bg-[#0B1120] border border-white/10 text-white text-sm rounded-lg px-2 py-1.5 focus:border-orange-500 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
