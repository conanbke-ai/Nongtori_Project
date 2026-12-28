import { checkUploads } from './support/media-integrity';
import { POST } from '../app/api/pest-capture/route';

checkUploads('pest-capture', POST);
