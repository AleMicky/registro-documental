#!/usr/bin/env bash

mkdir -p ./data/alf-repo-data
chown -R 33000 data/alf-repo-data

mkdir -p ./logs/alfresco
chown -R 33000 logs/alfresco

mkdir -p ./data/opensearch-data
chown 1000 ./data/opensearch-data

mkdir -p ./data/postgres-data
chown 999 ./data/postgres-data

mkdir -p ./logs/postgres
chown 999 logs/postgres

mkdir -p ./data/activemq-data
chown -R 33031 data/activemq-data
