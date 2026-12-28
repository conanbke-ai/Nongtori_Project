import { checkUploads } from './support/media-integrity';
import { POST } from '../app/api/video-upload/route';

checkUploads('video-upload', POST);
