import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { extname, join } from "path";
import { DocumentOwner } from './document-owner.entity';
var fs = require('fs');

export class FileUpload {
    constructor(private configService: ConfigService) {
    }

    getStaticFolderName() {

        return this.configService.get<string>('staticFolederName');
    }

    getbaseUrl() {

        return this.configService.get<string>('baseUrl');
    }
}

export const editFileName = (req, file, callback) => {
    const name = file.originalname.split('.')[0];
    const fileExtName = extname(file.originalname);
    const randomName = Array(8)
        .fill(null)
        .map(() => Math.round(Math.random() * 16).toString(16))
        .join('');
    callback(null, `${randomName}${fileExtName}`);
};

export const statticFileLocation = "static-files";

export const fileLocation = (req, file, callback) => {
    // Both become folder names, so accept only known owners and numeric ids.
    if (!Object.keys(DocumentOwner).includes(req.params.owner) || !/^\d+$/.test(req.params.oid)) {
        return callback(new BadRequestException('Invalid document owner'), null);
    }

    let dir = join(statticFileLocation, req.params.owner, req.params.oid);


    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, {
            recursive: true
        }, (e) => {
        });
    }
    callback(null, dir);
}