import React from 'react';
import { Award, CreditCard, Plus } from 'lucide-react';
import { StatsScrollContainer } from '../../../components/StatsScrollContainer';
import { getMetodoIcon } from './MetodosPagoTab';

export interface DynamicStatItem {
  label: string;
  count: number;
  rawKey: string;
}

interface CatalogosHeaderBarProps {
  activeTab: 'disciplinas' | 'metodos';
  dynamicStats: DynamicStatItem[];
  selectedCard: string | null;
  onSelectCard: (label: string) => void;
  onNewRecord: () => void;
}

export const CatalogosHeaderBar: React.FC<CatalogosHeaderBarProps> = ({
  activeTab,
  dynamicStats,
  selectedCard,
  onSelectCard,
  onNewRecord,
}) => {
  return (
    <div className="empleados-header-bar">
      <StatsScrollContainer>
        {dynamicStats.length === 0 ? (
          <div className="stat-pill">
            <div className="stat-pill-icon stat-pill-icon--primary">
              {activeTab === 'disciplinas' ? <Award size={18} /> : <CreditCard size={18} />}
            </div>
            <div className="stat-pill-info">
              <span className="stat-pill-label">
                {activeTab === 'disciplinas' ? 'Disciplinas y Cargos' : 'Métodos de Pago (POS & Nómina)'}
              </span>
              <span className="stat-pill-value">0</span>
            </div>
          </div>
        ) : (
          dynamicStats.map((stat, idx) => (
            <div
              key={idx}
              className={`stat-pill stat-pill-clickable ${selectedCard === stat.label ? 'stat-pill--selected' : ''}`}
              onClick={() => onSelectCard(stat.label)}
            >
              <div className="stat-pill-icon stat-pill-icon--primary">
                {activeTab === 'disciplinas' ? <Award size={18} /> : getMetodoIcon(stat.label, 18)}
              </div>
              <div className="stat-pill-info">
                <span className="stat-pill-label">{stat.label}</span>
                <span className="stat-pill-value">{stat.count}</span>
              </div>
            </div>
          ))
        )}
      </StatsScrollContainer>

      <button className="btn-primary-action" onClick={onNewRecord}>
        <Plus size={18} />
        <span>{activeTab === 'disciplinas' ? 'Nuevo Registro' : 'Nuevo Método'}</span>
      </button>
    </div>
  );
};
