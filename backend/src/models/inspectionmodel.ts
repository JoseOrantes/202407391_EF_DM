import type { Buffer } from 'node:buffer';
import type { Optional } from 'sequelize';
import { DataTypes, Model } from 'sequelize';

import { sequelize } from '../infrastructure/database/sequelize';

import User from './usermodel';

export type InspectionStatus = 'conforme' | 'no_conforme';
export type InspectionSeverity = 'baja' | 'media' | 'alta' | 'critica';

export interface InspectionTypeAttributes {
  id: number;
  nombre: string;
}

export class InspectionType extends Model<InspectionTypeAttributes> implements InspectionTypeAttributes {
  public id!: number;
  public nombre!: string;
}

InspectionType.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    nombre: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  },
  { sequelize, tableName: 'inspecta_tipos_inspeccion', timestamps: false }
);

interface SequenceAttributes {
  userId: number;
  ultimoNumero: number;
}

export class InspectionSequence extends Model<SequenceAttributes> implements SequenceAttributes {
  public userId!: number;
  public ultimoNumero!: number;
}

InspectionSequence.init(
  {
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      references: { model: User, key: 'id_user' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    ultimoNumero: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  },
  { sequelize, tableName: 'inspecta_secuencias', timestamps: false }
);

export interface InspectionAttributes {
  id: number;
  userId: number;
  tipoId: number;
  numero: number;
  codigo: string;
  nombreSitio: string;
  fechaInspeccion: string;
  estado: InspectionStatus;
  severidad: InspectionSeverity | null;
  observaciones: string | null;
  requiereSeguimiento: boolean;
  fechaSeguimiento: string | null;
  createdAt: Date;
}

type InspectionCreationAttributes = Optional<InspectionAttributes, 'id' | 'createdAt'>;

export class Inspection extends Model<InspectionAttributes, InspectionCreationAttributes> implements InspectionAttributes {
  public id!: number;
  public userId!: number;
  public tipoId!: number;
  public numero!: number;
  public codigo!: string;
  public nombreSitio!: string;
  public fechaInspeccion!: string;
  public estado!: InspectionStatus;
  public severidad!: InspectionSeverity | null;
  public observaciones!: string | null;
  public requiereSeguimiento!: boolean;
  public fechaSeguimiento!: string | null;
  public createdAt!: Date;
  public tipo?: InspectionType;
  public fotos?: InspectionPhoto[];
}

Inspection.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: User, key: 'id_user' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    tipoId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: InspectionType, key: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    numero: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
    codigo: { type: DataTypes.STRING(12), allowNull: false },
    nombreSitio: { type: DataTypes.STRING(60), allowNull: false },
    fechaInspeccion: { type: DataTypes.DATEONLY, allowNull: false },
    estado: { type: DataTypes.ENUM('conforme', 'no_conforme'), allowNull: false },
    severidad: { type: DataTypes.ENUM('baja', 'media', 'alta', 'critica'), allowNull: true },
    observaciones: { type: DataTypes.TEXT, allowNull: true },
    requiereSeguimiento: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    fechaSeguimiento: { type: DataTypes.DATEONLY, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    tableName: 'inspecta_inspecciones',
    timestamps: false,
    indexes: [
      { name: 'uq_inspecta_user_numero', unique: true, fields: ['userId', 'numero'] },
      { name: 'idx_inspecta_user_estado', fields: ['userId', 'estado'] },
    ],
  }
);

interface PhotoAttributes {
  id: number;
  inspeccionId: number;
  orden: number;
  mimeType: string;
  contenido: Buffer;
}

type PhotoCreationAttributes = Optional<PhotoAttributes, 'id'>;

export class InspectionPhoto extends Model<PhotoAttributes, PhotoCreationAttributes> implements PhotoAttributes {
  public id!: number;
  public inspeccionId!: number;
  public orden!: number;
  public mimeType!: string;
  public contenido!: Buffer;
}

InspectionPhoto.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    inspeccionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: { model: Inspection, key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    orden: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    mimeType: { type: DataTypes.STRING(10), allowNull: false },
    contenido: { type: DataTypes.BLOB('long'), allowNull: false },
  },
  {
    sequelize,
    tableName: 'inspecta_fotografias',
    timestamps: false,
    indexes: [{ name: 'uq_inspecta_foto_orden', unique: true, fields: ['inspeccionId', 'orden'] }],
  }
);

Inspection.belongsTo(InspectionType, { foreignKey: 'tipoId', as: 'tipo' });
Inspection.hasMany(InspectionPhoto, { foreignKey: 'inspeccionId', as: 'fotos' });
InspectionPhoto.belongsTo(Inspection, { foreignKey: 'inspeccionId', as: 'inspeccion' });
