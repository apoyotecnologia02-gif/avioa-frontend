import { api } from '@/lib/axios';
import type { GalleryPage, GalleryDetail, GalleryQuery } from './gallery-types';
const path = '/offers-manager/native/gallery';
export const galleryApi = {
  async list(params:GalleryQuery, signal?:AbortSignal):Promise<GalleryPage> {
    return (await api.get<GalleryPage>(path,{params,signal})).data;
  },
  async detail(id:string,option:string,page:number,signal?:AbortSignal):Promise<GalleryDetail> {
    return (await api.get<GalleryDetail>(`${path}/${encodeURIComponent(id)}`,{params:{opcion:option,page},signal})).data;
  },
};
