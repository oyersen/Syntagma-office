import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useOfficeState } from '@/api/office';
import { useDeleteSceneEntity, useSaveSceneEntity } from '@/api/panels';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';

interface SceneObjectRecord {
  id: string;
  name: string;
  type: string;
  x: number;
  z: number;
  rotation: number;
}

interface SceneRoomRecord {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  doorSide: string;
  doorOffset: number;
}

export const LayoutPage: React.FC = () => {
  const { activeOfficeId } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const saveObject = useSaveSceneEntity(activeOfficeId, 'objects');
  const deleteObject = useDeleteSceneEntity(activeOfficeId, 'objects');
  const toast = useToast();

  const objects = (state?.objects ?? []) as unknown as SceneObjectRecord[];
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('desk');
  const [x, setX] = useState('-3');
  const [z, setZ] = useState('4');
  const [rotation, setRotation] = useState('0');

  const resetForm = () => {
    setEditId(null);
    setName('');
    setType('desk');
    setX('-3');
    setZ('4');
    setRotation('0');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveObject.mutateAsync({
        id: editId ?? undefined,
        data: { name: name.trim(), type, x: Number(x), z: Number(z), rotation: Number(rotation) },
      });
      toast.success('Obje yerleşimi kaydedildi.');
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Koordinat doğrulaması başarısız.');
    }
  };

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <Card padding="md" className="w-full shrink-0 space-y-4 lg:w-[320px]">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-semibold text-text">
            {editId ? 'Obje Düzenle' : 'Yeni Ofis Objesi'}
          </h1>
          {editId && (
            <Button variant="ghost" size="sm" onClick={resetForm}>
              Yeni
            </Button>
          )}
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <Input label="Obje Adı" value={name} onChange={(e) => setName(e.target.value)} required />
          <Select
            label="Tür"
            value={type}
            onChange={(e) => setType(e.target.value)}
            options={[
              { value: 'desk', label: 'Çalışma Masası' },
              { value: 'meeting', label: 'Toplantı Masası' },
              { value: 'plant', label: 'Bitki' },
              { value: 'sofa', label: 'Koltuk' },
              { value: 'shelf', label: 'Dolap' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input label="X Koordinatı" type="number" value={x} onChange={(e) => setX(e.target.value)} required />
            <Input label="Z Koordinatı" type="number" value={z} onChange={(e) => setZ(e.target.value)} required />
          </div>
          <Select
            label="Dönüş"
            value={rotation}
            onChange={(e) => setRotation(e.target.value)}
            options={['0', '90', '180', '270'].map((v) => ({ value: v, label: `${v}°` }))}
          />
          <Button type="submit" className="w-full" isLoading={saveObject.isPending}>
            <Plus className="mr-1.5 h-4 w-4" />
            Kaydet
          </Button>
        </form>
        <p className="text-[11px] text-muted">
          20×16 ofis sınırları ve merkezi koridor kuralları sunucuda doğrulanır.
        </p>
      </Card>

      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {objects.map((o) => (
          <Card key={o.id} padding="md" className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <strong className="text-sm text-text">{o.name}</strong>
                <Badge size="sm">{o.type}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">
                ({o.x}, {o.z}) · {o.rotation}°
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditId(o.id);
                  setName(o.name);
                  setType(o.type);
                  setX(String(o.x));
                  setZ(String(o.z));
                  setRotation(String(o.rotation));
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => void deleteObject.mutateAsync(o.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const RoomsPage: React.FC = () => {
  const { activeOfficeId } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const saveRoom = useSaveSceneEntity(activeOfficeId, 'rooms');
  const deleteRoom = useDeleteSceneEntity(activeOfficeId, 'rooms');
  const toast = useToast();

  const rooms = (state?.rooms ?? []) as unknown as SceneRoomRecord[];
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [x, setX] = useState('6');
  const [z, setZ] = useState('4');
  const [width, setWidth] = useState('6');
  const [depth, setDepth] = useState('4');
  const [doorSide, setDoorSide] = useState('north');
  const [doorOffset, setDoorOffset] = useState('0');

  const resetForm = () => {
    setEditId(null);
    setName('');
    setX('6');
    setZ('4');
    setWidth('6');
    setDepth('4');
    setDoorSide('north');
    setDoorOffset('0');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveRoom.mutateAsync({
        id: editId ?? undefined,
        data: {
          name: name.trim(),
          x: Number(x),
          z: Number(z),
          width: Number(width),
          depth: Number(depth),
          doorSide,
          doorOffset: Number(doorOffset),
        },
      });
      toast.success('Oda yerleşimi kaydedildi.');
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Oda doğrulaması başarısız.');
    }
  };

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <Card padding="md" className="w-full shrink-0 space-y-4 lg:w-[320px]">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-semibold text-text">
            {editId ? 'Oda Düzenle' : 'Yeni Oda'}
          </h1>
          {editId && (
            <Button variant="ghost" size="sm" onClick={resetForm}>
              Yeni
            </Button>
          )}
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <Input label="Oda Adı" value={name} onChange={(e) => setName(e.target.value)} required />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Merkez X" type="number" value={x} onChange={(e) => setX(e.target.value)} required />
            <Input label="Merkez Z" type="number" value={z} onChange={(e) => setZ(e.target.value)} required />
            <Input label="Genişlik (4-12)" type="number" value={width} onChange={(e) => setWidth(e.target.value)} required />
            <Input label="Derinlik (4-10)" type="number" value={depth} onChange={(e) => setDepth(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="Kapı Yönü"
              value={doorSide}
              onChange={(e) => setDoorSide(e.target.value)}
              options={[
                { value: 'north', label: 'Kuzey' },
                { value: 'south', label: 'Güney' },
                { value: 'east', label: 'Doğu' },
                { value: 'west', label: 'Batı' },
              ]}
            />
            <Input
              label="Kapı Kayması"
              type="number"
              value={doorOffset}
              onChange={(e) => setDoorOffset(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" isLoading={saveRoom.isPending}>
            <Plus className="mr-1.5 h-4 w-4" />
            Kaydet
          </Button>
        </form>
      </Card>

      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
        {rooms.map((r) => (
          <Card key={r.id} padding="md" className="flex flex-col justify-between gap-3">
            <div>
              <strong className="text-sm text-text">{r.name}</strong>
              <p className="mt-1 text-xs text-muted">
                {r.width}×{r.depth} · ({r.x}, {r.z}) · kapı {r.doorSide}
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditId(r.id);
                  setName(r.name);
                  setX(String(r.x));
                  setZ(String(r.z));
                  setWidth(String(r.width));
                  setDepth(String(r.depth));
                  setDoorSide(r.doorSide);
                  setDoorOffset(String(r.doorOffset));
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => void deleteRoom.mutateAsync(r.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
