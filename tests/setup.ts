import 'dotenv/config';
import nock from 'nock';

nock.disableNetConnect();
nock.enableNetConnect((host) => host.includes('127.0.0.1') || host.includes('localhost'));

jest.setTimeout(30000);
