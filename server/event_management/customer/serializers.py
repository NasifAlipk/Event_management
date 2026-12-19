from rest_framework import serializers

from accounts.models import User


class CustomerSerializer(serializers.ModelSerializer):
    account_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'date_joined', 'account_status')

    def get_account_status(self, customer):
        return customer.customer_status
