import { DataTypes, Model } from 'sequelize';

import { sequelize } from '../infrastructure/database/sequelize';

import User from './usermodel';

interface InspectaProfileAttributes {
  userId: number;
  nombreCompleto: string;
  telefono: string;
  cargo: string;
  zonaAsignada: string;
}

export class InspectaProfile extends Model<InspectaProfileAttributes> implements InspectaProfileAttributes {
  public userId!: number;
  public nombreCompleto!: string;
  public telefono!: string;
  public cargo!: string;
  public zonaAsignada!: string;
}

InspectaProfile.init(
  {
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      references: { model: User, key: 'id_user' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    nombreCompleto: { type: DataTypes.STRING(200), allowNull: false },
    telefono: { type: DataTypes.STRING(50), allowNull: false },
    cargo: { type: DataTypes.STRING(100), allowNull: false },
    zonaAsignada: { type: DataTypes.STRING(100), allowNull: false },
  },
  { sequelize, tableName: 'inspecta_profiles', timestamps: false }
);

export default InspectaProfile;
