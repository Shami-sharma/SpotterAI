from rest_framework import serializers


class RankRoutesSerializer(serializers.Serializer):
    routes = serializers.ListField(child=serializers.DictField(), allow_empty=False)
